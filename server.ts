import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("fruitfrost.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_name TEXT NOT NULL,
    segment TEXT,
    city TEXT,
    tenure_months INTEGER,
    contract_type TEXT,
    monthly_revenue REAL,
    average_order_value REAL,
    order_frequency_per_month INTEGER,
    last_order_date TEXT,
    prev_3m_order_avg REAL,
    sku_count INTEGER,
    payment_delay_days INTEGER,
    delivery_issues_count INTEGER,
    feedback_text TEXT,
    nps_score INTEGER,
    complaint_count INTEGER,
    resolution_time_days INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // API Routes
  app.get("/api/customers", (req, res) => {
    const customers = db.prepare("SELECT * FROM customers ORDER BY created_at DESC").all();
    res.json(customers);
  });

  app.post("/api/customers", (req, res) => {
    const data = req.body;
    const insert = db.prepare(`
      INSERT INTO customers (
        customer_name, segment, city, tenure_months, contract_type, 
        monthly_revenue, average_order_value, order_frequency_per_month, 
        last_order_date, prev_3m_order_avg, sku_count, payment_delay_days, 
        delivery_issues_count, feedback_text, nps_score, complaint_count, 
        resolution_time_days
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = insert.run(
      data.customer_name, data.segment, data.city, data.tenure_months, data.contract_type,
      data.monthly_revenue, data.average_order_value, data.order_frequency_per_month,
      data.last_order_date, data.prev_3m_order_avg, data.sku_count, data.payment_delay_days,
      data.delivery_issues_count, data.feedback_text, data.nps_score, data.complaint_count,
      data.resolution_time_days
    );

    res.json({ id: result.lastInsertRowid });
  });

  app.post("/api/bulk-customers", (req, res) => {
    const customers = req.body;
    const insert = db.prepare(`
      INSERT INTO customers (
        customer_name, segment, city, tenure_months, contract_type, 
        monthly_revenue, average_order_value, order_frequency_per_month, 
        last_order_date, prev_3m_order_avg, sku_count, payment_delay_days, 
        delivery_issues_count, feedback_text, nps_score, complaint_count, 
        resolution_time_days
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const transaction = db.transaction((data) => {
      for (const item of data) {
        insert.run(
          item.customer_name || item.Customer_Name, 
          item.segment || item.Segment, 
          item.city || item.City, 
          item.tenure_months || item.Tenure_Months, 
          item.contract_type || item.Contract_Type,
          item.monthly_revenue || item.Monthly_Revenue || item.Revenue, 
          item.average_order_value || item.Average_Order_Value, 
          item.order_frequency_per_month || item.Order_Frequency_Per_Month || item.Order_Freq,
          item.last_order_date || item.Last_Order_Date, 
          item.prev_3m_order_avg || item.Previous_3_Month_Order_Avg, 
          item.sku_count || item.SKU_Count, 
          item.payment_delay_days || item.Payment_Delay_Days || item.Payment_Delay,
          item.delivery_issues_count || item.Delivery_Issues_Count || item.Delivery_Issues, 
          item.feedback_text || item.Feedback_Text || item.Sentiment, 
          item.nps_score || item.NPS_Score, 
          item.complaint_count || item.Complaint_Count, 
          item.resolution_time_days || item.Resolution_Time_Days
        );
      }
    });

    transaction(customers);
    res.json({ success: true, count: customers.length });
  });

  app.delete("/api/customers", (req, res) => {
    db.prepare("DELETE FROM customers").run();
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
