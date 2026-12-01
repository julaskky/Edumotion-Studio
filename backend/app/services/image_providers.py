
from __future__ import annotations

import asyncio
import base64
import json
from pathlib import Path
from typing import Any

import httpx

from app.core.config import settings


class ImageProviderError(Exception):
    pass


class ImageProvider:
    def __init__(self) -> None:
        self.timeout = settings.IMAGE_GENERATION_TIMEOUT

    def provider_status(self) -> dict[str, Any]:
        provider = settings.IMAGE_PROVIDER.lower().strip()

        return {
            "provider": provider,
            "available": self.is_configured(provider),
            "providers": {
                "openai": bool(settings.OPENAI_API_KEY),
                "stability": bool(settings.STABILITY_API_KEY),
                "comfyui": bool(settings.COMFYUI_WORKFLOW_PATH)
                and Path(settings.COMFYUI_WORKFLOW_PATH).is_file(),
            },
        }

    def is_configured(self, provider: str) -> bool:
        if provider == "openai":
            return bool(settings.OPENAI_API_KEY)

        if provider == "stability":
            return bool(settings.STABILITY_API_KEY)

        if provider == "comfyui":
            workflow = settings.COMFYUI_WORKFLOW_PATH
            return bool(workflow) and Path(workflow).is_file()

        return False

    async def generate(
        self,
        prompt: str,
        negative_prompt: str | None = None,
        width: int = 1024,
        height: int = 1024,
    ) -> tuple[bytes, str, str]:
        provider = settings.IMAGE_PROVIDER.lower().strip()

        if not self.is_configured(provider):
            raise ImageProviderError(
                f"Image provider '{provider}' is not configured. "
                "Configure its API key or workflow in the environment settings."
            )

        if provider == "openai":
            content, mime = await self._openai(prompt, width, height)
        elif provider == "stability":
            content, mime = await self._stability(
                prompt, negative_prompt, width, height
            )
        elif provider == "comfyui":
            content, mime = await self._comfyui(
                prompt, negative_prompt, width, height
            )
        else:
            raise ImageProviderError(
                "Unsupported IMAGE_PROVIDER. Use openai, stability, or comfyui."
            )

        if not content:
            raise ImageProviderError("The image provider returned an empty image.")

        return content, mime, provider

    async def _openai(
        self, prompt: str, width: int, height: int
    ) -> tuple[bytes, str]:
        url = "https://api.openai.com/v1/images/generations"

        headers = {
            "Authorization": f"Bearer {settings.OPENAI_API_KEY}",
            "Content-Type": "application/json",
        }

        payload = {
            "model": settings.OPENAI_IMAGE_MODEL,
            "prompt": prompt,
            "size": self._openai_size(width, height),
            "n": 1,
        }

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.post(
                    url, headers=headers, json=payload
                )
                response.raise_for_status()
                data = response.json()

            encoded = data["data"][0].get("b64_json")
            if not encoded:
                raise ImageProviderError(
                    "OpenAI did not return image data in b64_json format."
                )

            return base64.b64decode(encoded), "image/png"

        except httpx.HTTPStatusError as exc:
            detail = exc.response.text[:1000]
            raise ImageProviderError(
                f"OpenAI image generation failed: {detail}"
            ) from exc
        except (httpx.HTTPError, KeyError, ValueError) as exc:
            raise ImageProviderError(
                f"Could not generate an image with OpenAI: {exc}"
            ) from exc

    async def _stability(
        self,
        prompt: str,
        negative_prompt: str | None,
        width: int,
        height: int,
    ) -> tuple[bytes, str]:
        headers = {
            "Authorization": f"Bearer {settings.STABILITY_API_KEY}",
            "Accept": "image/*",
        }

        data = {
            "prompt": prompt,
            "output_format": "png",
            "aspect_ratio": self._stability_aspect_ratio(width, height),
        }

        if negative_prompt:
            data["negative_prompt"] = negative_prompt

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.post(
                    settings.STABILITY_API_URL,
                    headers=headers,
                    data=data,
                )
                response.raise_for_status()

            content_type = response.headers.get(
                "content-type", "image/png"
            ).split(";")[0]

            if not content_type.startswith("image/"):
                raise ImageProviderError(
                    "Stability AI returned a non-image response."
                )

            return response.content, content_type

        except httpx.HTTPStatusError as exc:
            detail = exc.response.text[:1000]
            raise ImageProviderError(
                f"Stability AI image generation failed: {detail}"
            ) from exc
        except httpx.HTTPError as exc:
            raise ImageProviderError(
                f"Could not connect to Stability AI: {exc}"
            ) from exc

    async def _comfyui(
        self,
        prompt: str,
        negative_prompt: str | None,
        width: int,
        height: int,
    ) -> tuple[bytes, str]:
        workflow_path = Path(settings.COMFYUI_WORKFLOW_PATH)

        try:
            workflow = json.loads(workflow_path.read_text(encoding="utf-8"))
        except Exception as exc:
            raise ImageProviderError(
                f"Could not read the ComfyUI workflow: {exc}"
            ) from exc

        replacements = {
            "{{PROMPT}}": prompt,
            "{{NEGATIVE_PROMPT}}": negative_prompt or "",
            "{{WIDTH}}": str(width),
            "{{HEIGHT}}": str(height),
        }

        def replace_values(value: Any) -> Any:
            if isinstance(value, dict):
                return {
                    key: replace_values(item)
                    for key, item in value.items()
                }
            if isinstance(value, list):
                return [replace_values(item) for item in value]
            if isinstance(value, str):
                for old, new in replacements.items():
                    value = value.replace(old, new)
            return value

        workflow = replace_values(workflow)
        base_url = settings.COMFYUI_BASE_URL.rstrip("/")

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                queued = await client.post(
                    f"{base_url}/prompt",
                    json={"prompt": workflow},
                )
                queued.raise_for_status()
                prompt_id = queued.json().get("prompt_id")

                if not prompt_id:
                    raise ImageProviderError(
                        "ComfyUI did not return a prompt ID."
                    )

                history_data = None
                attempts = max(1, int(self.timeout / 2))

                for _ in range(attempts):
                    await asyncio.sleep(2)
                    history_response = await client.get(
                        f"{base_url}/history/{prompt_id}"
                    )
                    history_response.raise_for_status()
                    history = history_response.json()
                    history_data = history.get(prompt_id)

                    if history_data and history_data.get("outputs"):
                        break

                if not history_data or not history_data.get("outputs"):
                    raise ImageProviderError(
                        "ComfyUI did not finish generating the image in time."
                    )

                for node_output in history_data["outputs"].values():
                    images = node_output.get("images", [])
                    if not images:
                        continue

                    image_info = images[0]
                    image_response = await client.get(
                        f"{base_url}/view",
                        params={
                            "filename": image_info["filename"],
                            "subfolder": image_info.get("subfolder", ""),
                            "type": image_info.get("type", "output"),
                        },
                    )
                    image_response.raise_for_status()
                    mime = image_response.headers.get(
                        "content-type", "image/png"
                    ).split(";")[0]
                    return image_response.content, mime

            raise ImageProviderError(
                "ComfyUI completed without returning an output image."
            )

        except httpx.HTTPStatusError as exc:
            detail = exc.response.text[:1000]
            raise ImageProviderError(
                f"ComfyUI request failed: {detail}"
            ) from exc
        except httpx.HTTPError as exc:
            raise ImageProviderError(
                f"Could not connect to ComfyUI: {exc}"
            ) from exc

    @staticmethod
    def _openai_size(width: int, height: int) -> str:
        if width > height:
            return "1536x1024"
        if height > width:
            return "1024x1536"
        return "1024x1024"

    @staticmethod
    def _stability_aspect_ratio(width: int, height: int) -> str:
        ratio = width / height if height else 1

        if ratio >= 1.6:
            return "16:9"
        if ratio >= 1.2:
            return "4:3"
        if ratio <= 0.625:
            return "9:16"
        if ratio <= 0.85:
            return "3:4"
        return "1:1"


image_provider = ImageProvider()
