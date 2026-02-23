CREATE TABLE IF NOT EXISTS records (
    id BIGSERIAL PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    name VARCHAR(255) NOT NULL,
    value DECIMAL(18, 4) NOT NULL,
    metadata JSONB NOT NULL
);

-- Efficient seeding of 10 million rows
INSERT INTO records (name, value, metadata)
SELECT 
    'Product ' || i,
    (random() * 1000)::DECIMAL(18, 4),
    jsonb_build_object(
        'category', CASE WHEN i % 3 = 0 THEN 'Electronics' WHEN i % 3 = 1 THEN 'Books' ELSE 'Home' END,
        'tags', jsonb_build_array('sale', 'new'),
        'details', jsonb_build_object('weight', random() * 10, 'dimensions', '10x20x30')
    )
FROM generate_series(1, 10000000) AS i;

CREATE INDEX idx_records_created_at ON records (created_at);
