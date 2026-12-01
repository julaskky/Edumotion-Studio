
export interface StoryboardShot {
  id: string;
  shot_number: number;
  visual_prompt: string;
  composition: string;
  camera_direction: string;
  animation_direction: string;
  on_screen_text: string[];
  narration_focus: string;
  duration_seconds: number;
  assets: Record<string, unknown>[];
}

export interface StoryboardScene {
  id: string;
  script_scene_id: string;
  order: number;
  title: string;
  purpose: string;
  narration_summary: string;
  visual_style: string;
  shots: StoryboardShot[];
  transition: string;
  total_duration_seconds: number;
}

export interface VideoStoryboard {
  title: string;
  global_style: string;
  visual_direction: string;
  color_and_lighting: string;
  typography: string;
  scenes: StoryboardScene[];
}
