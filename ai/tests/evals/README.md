# Evals

Golden questions run against the real LLM, checking the agent picks the right tools.
These are slow and need Ollama, so keep them out of the fast `pytest tests/unit tests/integration` run.

Suggested format (`cases.jsonl`, one per line):

```json
{"question": "do you have any polo shirts?", "expected_tools": ["search_products"]}
{"question": "show details for slug classic-polo-270008", "expected_tools": ["get_product_details"]}
```
