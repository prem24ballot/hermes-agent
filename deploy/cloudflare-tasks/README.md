# Routine tasks on Workers AI

The local Hermes agent reads text from stdin and sends a single text task to the authenticated Cloudflare Worker. The Worker calls Meta Llama 3.1 8B Instruct Fast through a Workers AI binding. Each invocation uses a temporary Hermes profile and an empty toolset. The two tasks are summarization and action-item extraction. The machine running Hermes must be available while a task runs.

## Deploy the model endpoint

Choose a Worker name in wrangler.jsonc. Generate a strong random TASK_TOKEN and store it in a private JSON file outside the checkout (format shown below). Keep a copy for the client.

```json
{"TASK_TOKEN":"replace-with-a-generated-secret"}
```

From this directory, use an authenticated Wrangler CLI with Workers and AI permissions.

```sh
wrangler deploy --secrets-file /path/to/private-secrets.json
```

GET /health checks Worker routing. GET /v1/models and POST /v1/chat/completions require the bearer token. The model endpoint accepts non-streaming text messages and limits output to 1,024 tokens.

## Run a task

From the fork root, use a Python environment with Hermes dependencies. Set TASK_BASE_URL to your deployed Worker URL with /v1 appended, and supply TASK_TOKEN through your environment.

```sh
printf '%s\n' 'Mira will send the invoice by Friday.' | PYTHONPATH="$PWD" python deploy/cloudflare-tasks/task.py actions
printf '%s\n' 'Delivery moved to Monday. The budget stays at $500.' | PYTHONPATH="$PWD" python deploy/cloudflare-tasks/task.py summarize
```

Tasks accept up to 12,000 characters of source text. Review output before acting on it. The model can omit details or infer a date incorrectly. Hosting the Hermes process itself on Cloudflare requires a container deployment and a Workers Paid plan.
