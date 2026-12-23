---
"@trueberryless/starlight-plugins-docs-components": patch
---

Fixes builds failing when the resource lists can't be fetched. The plugin now retries once, then logs a warning and uses a bundled copy of the lists.
