# Polyglot Data Export Engine

A high-performance, memory-efficient data export engine that streams large datasets (10M rows) to CSV, JSON, XML, and Parquet formats.

## Setup

1.  Clone the repository.
2.  Ensure Docker and Docker Compose are installed.
3.  Run the following command to start the application and database:
    ```bash
    docker-compose up --build
    ```
4.  The database will automatically seed with 10,000,000 rows. This may take a few minutes.

## API Documentation

### Create Export Job
`POST /exports`
-   **format**: `csv`, `json`, `xml`, or `parquet` (required)
-   **columns**: Array of objects with `source` (DB column) and `target` (Export column) (required)
-   **compression**: `gzip` (optional, text formats only)

Example:
```json
{
  "format": "csv",
  "columns": [
    {"source": "id", "target": "ID"},
    {"source": "name", "target": "Product Name"},
    {"source": "metadata", "target": "Details"}
  ],
  "compression": "gzip"
}
```

### Download Export
`GET /exports/{exportId}/download`
-   Streams the data in the requested format.

### Performance Benchmark
`GET /exports/benchmark`
-   Runs a full 10M row export for all formats and returns metrics.

## Architecture

-   **Streaming**: Data is streamed from PostgreSQL using `pg-query-stream` and processed row-by-row to maintain constant low memory usage (< 256MB).
-   **Writers**: Custom streaming writers for CSV, JSON, XML, and Parquet.
-   **Compression**: Supports on-the-fly Gzip compression for text-based formats.
-   **Containerization**: Fully containerized with Docker and optimized with multi-stage builds.
