ALTER TABLE sales_orders
    ADD COLUMN IF NOT EXISTS customer_email text,
    ADD COLUMN IF NOT EXISTS fulfillment_method text,
    ADD COLUMN IF NOT EXISTS delivery_region text,
    ADD COLUMN IF NOT EXISTS delivery_fee_ngn numeric(12, 2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS customer_note text,
    ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'unpaid';

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'sales_orders_fulfillment_method_check'
          AND conrelid = 'sales_orders'::regclass
    ) THEN
        ALTER TABLE sales_orders
            ADD CONSTRAINT sales_orders_fulfillment_method_check
            CHECK (
                fulfillment_method IS NULL
                OR fulfillment_method IN ('pickup', 'delivery')
            );
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'sales_orders_delivery_fee_nonnegative_check'
          AND conrelid = 'sales_orders'::regclass
    ) THEN
        ALTER TABLE sales_orders
            ADD CONSTRAINT sales_orders_delivery_fee_nonnegative_check
            CHECK (delivery_fee_ngn >= 0);
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'sales_orders_payment_status_check'
          AND conrelid = 'sales_orders'::regclass
    ) THEN
        ALTER TABLE sales_orders
            ADD CONSTRAINT sales_orders_payment_status_check
            CHECK (payment_status IN ('unpaid', 'paid', 'refunded'));
    END IF;
END
$$;
