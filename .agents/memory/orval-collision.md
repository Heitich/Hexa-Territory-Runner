---
name: Orval TS2308 collision rule
description: Orval generates duplicate type names when operations have both path params AND query params
---

Operations in the OpenAPI spec that have BOTH path parameters AND query parameters cause TS2308 (duplicate identifier) in the generated types. Orval generates two parameter types with the same name.

**Why:** Orval's type generation creates `<OperationId>Params` for query params and also needs to represent path params, leading to collisions when both exist.

**How to apply:** In the OpenAPI spec, when an endpoint needs both path params and query params, use ONLY one type (prefer path params for resource identification, query params for filtering). If the endpoint must have both, split into two separate operations or use a workaround like embedding the path param in the query.
