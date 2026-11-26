# Feature Specification: Automated Asset Generation via Studio Flow Pipeline

## 1. Overview and Business Objectives

- Purpose: Integrate EzGame development workflows with the local Studio Flow automation service (http://localhost:8000). This enables instant generation of high-fidelity game covers, board textures, badges, and transparent UI icons without manual mockups or browser automation.
- Target Audience: EzGame core development team, subagents, and automated asset generation workflows.
- Estimated Scope: Medium (Architecture, utility client, asset pipeline script, and subagent tool integration).

## 2. Resource and Prerequisite Checklist

- External Services: Local Studio Flow FastAPI Server (http://localhost:8000), BiRefNet SOTA transparent cutout service, Gemini CDP raw image generator.
- Endpoints Utilized:
  - POST /api/workflow/execute (Trigger asynchronous image generation job)
  - GET /api/jobs/{job_id} (Poll job execution status and retrieve URLs)
- Target Asset Directory Structure:
  - Game Covers (3:4 ratio, 600x800): public/games/[game-name].png
  - Game Board Textures (1:1 ratio, 512x512 / 1024x1024): public/textures/[texture-name].png
  - Game Vectors / Icons (transparent cutouts): public/games/[game-name]/[asset-name].png
- Configuration and Environment Variables:
  - STUDIO_API_URL (Defaults to http://localhost:8000)
  - STUDIO_POLL_INTERVAL_MS (Defaults to 2500)
  - STUDIO_TIMEOUT_SECONDS (Defaults to 120)

## 3. Workflow State Machine and Architecture

```mermaid
flowchart TD
    A["Trigger Request: Prompt, Dimensions, Output Type"] --> B["POST /api/workflow/execute"]
    B --> C{"HTTP 200 Received?"}
    C -- No --> D["Report Error and Stop"]
    C -- Yes --> E["Extract job_id and poll_url"]
    E --> F["Wait 2500ms Interval"]
    F --> G["GET /api/jobs/job_id"]
    G --> H{"Job Status"}
    H -- queued / running --> F
    H -- failed --> I["Raise Pipeline Execution Error"]
    H -- completed --> J["Identify Target URL based on mode"]
    J --> K["Download Asset Stream to Local Disk"]
    K --> L["Image Integrity Validation"]
    L --> M["Link and Register in EzGame Codebase"]
```

### 3.1 Pipeline Execution Modes

1. Mode 1: Transparent Game Asset / Piece (transparent_url)
   - Removes all background elements via BiRefNet.
   - Retains pure alpha channel for UI tokens, chess pieces, and decorative leaves.
2. Mode 2: Framed Game Cover / Banner (banner_url)
   - Framed with custom background color and dimensional clamping (e.g. 600x800 or 1280x720).
   - Used directly for lobby catalog cards.
3. Mode 3: Raw Texture (raw_url)
   - Seamless textures for boards and canvas backgrounds without framing overlays.

### 3.2 Failure and Security Boundaries

- Strict No-Mock Rule: If Studio Flow is offline or an image generation fails, the system must not create crude placeholder geometry or synthetic mock canvases. It must immediately halt and notify the user.
- Local Storage Isolation: Generated images must be downloaded directly into designated public/ directories and verified before updating React component references.

## 4. Architectural Breakdown

- Automation Script / Helper: scripts/studio-image-gen.ts (or scripts/studio-image-gen.py)
  - Handles HTTP POST request with typed configuration.
  - Implements exponential or fixed polling loop with maximum timeout lockout.
  - Automatically streams and saves image files directly into the repository.
- Agent Skill Integration:
  - Create standard prompt presets matching EzGame Design System standards (claymorphic 3D, high contrast, warm wood palettes, natural lighting).

## 5. Step-by-Step Implementation Checklist

- [ ] Phase 1: API Client Definition and Health Check
  - Implement health ping to verify http://localhost:8000 status before dispatching jobs.
  - Create typed interfaces for StudioExecuteRequest, StudioJobResponse, and StudioJobStatus.

- [ ] Phase 2: Preset Generation Template System
  - Define standard preset parameters in scripts/studio-presets.json:
    - Game Cover Preset: width 600, height 800, contrast 1.05, sharpness 1.1
    - Game Piece Preset: transparent true, contrast 1.1, sharpness 1.2
    - Seamless Wood/Cloth Texture Preset: width 512, height 512, raw true

- [ ] Phase 3: CLI Runner Script for Asset Generation
  - Build script allowing command execution:
    bun run scripts/gen-asset.ts --game caro --type cover --prompt "..."
  - Include file size and dimension validation upon download.

- [ ] Phase 4: Verification and Quality Gate
  - Test end-to-end flow with a sample asset.
  - Ensure zero decorative emojis in script logs and documentation.
  - Validate image format and compression.
