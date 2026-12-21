# StyleMe: AI Virtual Try-On and Fashion Assistant

**Live demo:** https://styleme.kisang.tech

StyleMe lets a user upload a photo, browse garments collected from online shopping platforms, see how a garment looks on them, and get outfit suggestions from an AI stylist. It is a solo major project (IS4270) built for the B.Tech in Computer Science and Engineering at Manipal University Jaipur, supervised by Dr. Usha Choudhary (June 2026).

<!-- FILL: add docs/screenshot.png (three-panel UI) and docs/tryon-example.png (real before/after result) -->
![StyleMe interface](docs/screenshot.png)

## The interface

The page has three panels:

| Left | Middle | Right |
|---|---|---|
| Chat with the AI stylist (outfit suggestions, streamed token by token) | Garment catalogue with colour filter and search | Photo upload (drag and drop or camera) and the try-on result, with a thumbs up/down rating |

## Features

- **Catalogue pipeline:** a scraper collects garment data and images from shopping platforms and stores them in PostgreSQL and MinIO. Platforms currently supported: **[Myntra]**. <!-- FILL: list only the platforms whose spiders really work -->
- **Virtual try-on:** FASHN `vton-v1.5` generates an image of the user wearing the selected garment.
- **AI stylist:** a Gemma model answers fashion questions, keeps session context, and streams its reply with server-sent events. Off-topic requests are filtered with Pydantic validation.
- **Asynchronous jobs:** try-on requests go into a Redis queue, and a dispatcher sends them to a GPU node, so the site stays responsive while images are generated.
- **Feedback loop:** users can rate each result. Ratings are stored (one per job) to build a dataset for future model improvement.
- **Deployment:** everything runs in Docker Compose, with automated deployment through GitHub Actions.

## Models and versions

StyleMe has gone through several versions. This table records what each one used.

<!-- FILL: keep only versions that really existed, and complete the unknown cells. Do not claim fine-tuning or a version you did not run. -->

| Version | Date | Try-on model | Assistant model | Hosting and notes |
|---|---|---|---|---|
| v1 | March 2026 (project report) | FASHN `vton-v1.5` (as released) | Gemma 3 27B | Rented GPU nodes (Lightning AI); URLs injected through environment variables |
| v2 | April | FASHN `vton-v1.5` [fine-tuned variant] | Gemma 4 (multimodal) |  self-hosted, prompt filtering |
| v3 | April | [model] | [Gemma 3 / Gemma 4] | Web app. live(aggregated products, ai assistant, try-on feature |

**Licensing note:** Gemma is an open-weight model released under Google's Gemma Terms of Use. For FASHN `vton-v1.5`, see its model card for the current licence before reusing it commercially.

### Fine-tuning status

<!-- CHOOSE ONE and delete the other. -->

- **If not done:** The try-on model is used as released. Fine-tuning on Indian garments is planned. The feedback ratings in `tryon_feedback` are intended as training signal. Most published try-on models are trained on Western garment datasets, which is why this is a priority.
- **If done:** Fine-tuned on [dataset name and size] using [method, e.g. LoRA], for [number] epochs on [GPU]. See `training/` for scripts and `docs/finetune-results.md` for before/after samples and the evaluation method.

## Architecture

![Architecture](docs/architecture.png)

1. **Frontend:** Next.js (App Router, TypeScript) on its own VM, proxying API calls to the backend.
2. **Backend:** FastAPI (Uvicorn) with endpoints for the catalogue, try-on jobs, feedback, stylist chat and image streaming.
3. **Queue:** Redis, with a dispatcher process that sends jobs to GPU workers.
4. **Storage:** PostgreSQL for metadata and job status, MinIO (S3-compatible) for images.
5. **GPU nodes:** rented on demand. They host the try-on model and the stylist model, and their URLs change on restart, so they are set through environment variables.

The backend VM has under 1 GB of RAM, so every service is containerised with memory limits.

### API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Health check |
| GET | `/api/garments` | Paginated catalogue with optional colour filter |
| POST | `/api/tryon/submit` | Upload a photo and garment ID, enqueue a job |
| GET | `/api/tryon/status/{job_id}` | Poll job status and result URL |
| POST | `/api/tryon/feedback` | Store thumbs up/down (idempotent per job) |
| POST | `/api/stylist/chat` | Stylist chat with SSE streaming |
| GET | `/api/stylist/health` | Check the stylist node |
| GET | `/api/image/{bucket}/{key}` | Stream an image from MinIO |

## Performance

Measured with a single user on the deployed VM (project report, June 2026):

| Operation | Average latency |
|---|---|
| Catalogue load (100 items) | 230 ms |
| Try-on job submission | 380 ms |
| Status poll | 45 ms |
| Try-on inference (cold start) | 25-28 s |
| Stylist first token | 1.8 s |
| Stylist full response (~150 tokens) | 12 s |

<!-- FILL: re-measure warm-start inference (the report's ~40 s warm figure looks inconsistent with the cold figure) and add a concurrent-user test. -->

The demo works for single users. Serving many users at once would need faster GPUs, several workers and request limits. That is the main next step.

## Limitations

- Upper-body garments only (shirts, t-shirts, jackets, kurtas).
- The scraper supports [Myntra]. Other platforms need their own spiders.
- The scraper currently runs on a local machine, and its output is copied to the server.
- English only. No user accounts yet.
- Try-on takes tens of seconds, and cold starts are slower.
- User photos are kept temporarily in Redis (cleared after 24 hours) and are not used for training.
- Scrape responsibly: respect each site's terms and robots rules, and use the catalogue for demonstration only.

## Run locally

```bash
git clone https://github.com/devi-kisang/[repo-name].git
cd [repo-name]
cp .env.example .env     # set the database, MinIO, Redis and GPU node values
docker compose up --build
```

Frontend: http://localhost:3000  Backend docs: http://localhost:8000/docs

## Deployment

A push to `main` triggers GitHub Actions, which builds the images and updates the VMs. Secrets (database passwords, MinIO keys, GPU node URLs and tokens) are stored as GitHub Secrets and written to a local `.env` on each VM.

## Author

Divyajeetsinh Solanki, B.Tech CSE (IoT and Intelligent Systems), Manipal University Jaipur.

## Acknowledgements

FASHN AI (`vton-v1.5`), Google (Gemma), and the open-source tools this stack depends on.

## Licence

<!-- FILL: add a LICENSE file (for example MIT) and name it here. -->
