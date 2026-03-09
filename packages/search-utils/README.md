# @catalogworks/search-utils

Utilities for usage with Catalog's meilisearch engine.

## Package Contents

### `filter`

This package contains a type-safe meilisearch filter query expression builder.

```typescript
import {filter} from "@catalogworks/search-utils/filter"
```

### `types`

This package contains types for usage with meilisearch query responses.

```typescript
import type {UserHit} from "@catalogworks/search-utils/types"
```

Exported types include full multisearch result responses, and full types for each index document type.

## Development

To install dependencies:

```bash
bun install
```

To run tests:

```bash
bun test
```

