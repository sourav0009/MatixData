// Import dependencies
const mqtt = require('mqtt');
const mysql = require('mysql2/promise');
require('dotenv').config();

// ✅ MySQL connection pool (from your .env file)
const pool = mysql.createPool({
  host: process.env.DB_HOST,         // md-ht-6.webhostbox.net
  user: process.env.DB_USER,         // plumutzm_souvik
  password: process.env.DB_PASSWORD, // G*j8mb~Szid{
  database: process.env.DB_NAME,     // plumutzm_api1
  waitForConnections: true,
  connectionLimit: process.env.CONNECTION_LIMIT || 10,
  queueLimit: 0,
});

// 🔍 Create table automatically if it doesn’t exist
(async () => {
  try {
    const connection = await pool.getConnection();
    console.log("✅ MySQL connection successful!");

    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS mqtt_messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        topic VARCHAR(255),
        message TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await connection.query(createTableQuery);
    console.log("📁 Table 'mqtt_messages' is ready!");
    connection.release();
  } catch (err) {
    console.error("❌ Failed to connect to MySQL:", err.message);
  }
})();

// ✅ MQTT broker details
const broker = 'mqtt://119.18.62.146:1883';

// ✅ Topics to subscribe
const topics = [
  'detecter/camera1',
  'detecter/camera2',
  'detecter/radar1',
  'detecter/radar1_1',
  'detecter/radar2',
  'detecter/radar2_1'
];

// ✅ Connect to MQTT broker
const client = mqtt.connect(broker);

client.on('connect', () => {
  console.log('✅ Connected to MQTT Broker:', broker);
  topics.forEach((topic) => {
    client.subscribe(topic, (err) => {
      if (!err) console.log('📡 Subscribed to:', topic);
      else console.error('❌ Subscription error for topic:', topic, err);
    });
  });
});

// ✅ On receiving message from broker
client.on('message', async (topic, message) => {
  const msg = message.toString();
  console.log(`\n📥 Topic: ${topic}`);
  console.log(`📦 Message: ${msg}`);

  // Insert message into MySQL
  try {
    const sql = 'INSERT INTO mqtt_messages (topic, message, timestamp) VALUES (?, ?, NOW())';
    await pool.query(sql, [topic, msg]);
    console.log('💾 Message saved to MySQL successfully!');
  } catch (err) {
    console.error('⚠️ MySQL insert error:', err.message);
  }
});

// Handle MQTT connection errors
client.on('error', (err) => {
  console.error('⚠️ MQTT Connection Error:', err);
});
