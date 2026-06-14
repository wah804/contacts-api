# Contacts Book RESTful API

A fully compliant RESTful API built with ExpressJS and Node.js for managing contact information. This project is developed as part of the WDV442 Advanced Serverside Languages curriculum.

## Features

- **Full RESTful CRUD Operations**: Support for Create, Read, Update, and Delete endpoints under the `/contacts` and `/v1/contacts` namespaces.
- **Advanced Query Support**:
  - **Filtering**: Header-based filtering (`X-Filter-By`, `X-Filter-Operator`, `X-Filter-Value`).
  - **Sorting**: Query-based sorting (`sort` and `direction` parameters).
  - **Pagination**: Page and size/limit-based pagination with automated next/prev and total header updates (`X-Page-Total`, `X-Results-Total`, `X-Page-Next`, `X-Page-Prev`).
- **Security & Integrations**:
  - **CORS Support**: Configured to allow cross-origin requests from tools like the Swagger OpenAPI UI.
  - **Content-Security-Policy (CSP)**: Headers configured to ensure secure connections in browser-based tools.
  - **Chrome DevTools Endpoint**: Handled cleanly to prevent integration errors.
- **Robust Error Handling**: Centralized exception handling that maps custom model and pager validation exceptions to appropriate HTTP status codes (`400`, `404`, `416`).
- **Runtime Library Patches**: Includes automatic runtime monkey-patches for upstream bugs in the `@jworkman-fs/asl` exception exports.

---

## Installation & Setup

1. **Clone and Navigate**:
   ```bash
   git clone https://github.com/wah804/contacts-api.git
   cd contacts-api
   ```

2. **Select Node Version**:
   Ensure you are using **Node 18** (which is compatible with the library's precompiled binary bindings):
   ```bash
   nvm use 18
   ```

3. **Install Dependencies**:
   ```bash
   npm install
   ```

---

## Running the Application

To start the API server locally on port `8080`:

```bash
node index.js
```

The server will display:
```
Contacts API server is running on port 8080
```

---

## API Endpoints

All resource routes are registered under both `/` and `/v1/` prefixes.

| Method | Endpoint | Description |
|---|---|---|
| **GET** | `/v1/contacts` | List contacts (supports filtering, sorting, pagination) |
| **POST** | `/v1/contacts` | Create a new contact |
| **GET** | `/v1/contacts/:id` | Retrieve details of a single contact |
| **PUT** | `/v1/contacts/:id` | Update details of a single contact |
| **DELETE** | `/v1/contacts/:id` | Remove a contact |

---

## Running Tests

To execute the integration test suite and verify the API compatibility:

```bash
npm test
```
