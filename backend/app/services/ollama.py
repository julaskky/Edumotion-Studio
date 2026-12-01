
import json
import re

import httpx

from app.core.config import settings


class OllamaError(Exception):
    """Raised when communication with Ollama fails."""


class OllamaService:
    def __init__(self) -> None:
        self.base_url = settings.OLLAMA_BASE_URL.rstrip("/")
        self.model = settings.OLLAMA_MODEL

    async def generate_json(
        self,
        system_prompt: str,
        user_prompt: str,
        *,
        num_predict: int = 1400,
        num_ctx: int = 4096,
    ) -> dict:
        payload = {
            "model": self.model,
            "system": system_prompt,
            "prompt": user_prompt,
            "stream": False,
            "format": "json",
            "keep_alive": "30m",
            "options": {
                "temperature": 0.2,
                "num_ctx": num_ctx,
                "num_predict": num_predict,
            },
        }

        timeout = httpx.Timeout(
            connect=10.0,
            read=1200.0,
            write=60.0,
            pool=30.0,
        )

        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                response = await client.post(
                    f"{self.base_url}/api/generate",
                    json=payload,
                )
                response.raise_for_status()

        except httpx.TimeoutException as exc:
            raise OllamaError(
                "Ollama generation timed out after 20 minutes. "
                "The local model may be overloaded or generating too slowly."
            ) from exc

        except httpx.HTTPError as exc:
            raise OllamaError(
                f"Unable to communicate with Ollama: {exc}"
            ) from exc

        try:
            data = response.json()
        except ValueError as exc:
            raise OllamaError(
                "Ollama returned an invalid response."
            ) from exc

        raw_response = data.get("response")

        if not raw_response:
            raise OllamaError(
                "Ollama returned an empty response."
            )

        try:
            return self._parse_json(raw_response)

        except OllamaError as exc:
            done_reason = data.get("done_reason", "unknown")
            eval_count = data.get("eval_count", "unknown")

            if done_reason == "length":
                raise OllamaError(
                    f"Ollama reached its output limit of "
                    f"{num_predict} tokens before completing JSON."
                ) from exc

            raise OllamaError(
                f"{exc} Generation details: "
                f"done_reason={done_reason}, "
                f"generated_tokens={eval_count}."
            ) from exc

    @staticmethod
    def _parse_json(raw_response: str) -> dict:
        cleaned = raw_response.strip()

        try:
            result = json.loads(cleaned)

            if not isinstance(result, dict):
                raise OllamaError(
                    "Ollama returned JSON, but the root value was not an object."
                )

            return result

        except json.JSONDecodeError:
            pass

        match = re.search(
            r"\{.*\}",
            cleaned,
            flags=re.DOTALL,
        )

        if not match:
            raise OllamaError(
                "Ollama did not return valid JSON."
            )

        try:
            result = json.loads(match.group(0))
        except json.JSONDecodeError as exc:
            raise OllamaError(
                "Ollama returned malformed JSON."
            ) from exc

        if not isinstance(result, dict):
            raise OllamaError(
                "Ollama returned JSON, but the root value was not an object."
            )

        return result


ollama_service = OllamaService()
