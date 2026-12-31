import 'dotenv/config';
import app from './app.js';
import http from 'http';
import connectDB from './config/db.js';
import { startSlotExpiryJob } from './jobs/slot-expiry.job.js';
import { initializeSocket } from './config/socket.js';
const PORT = process.env.PORT || 5000;
const startServer = async () => {
  try {
    await connectDB(); // Connect to MongoDB before starting the server  
    const server = http.createServer(app); //  creates raw http server  instead od app.listen(express server) used because we want to use the same server instance for socket.io and express server
    initializeSocket(server);
    startSlotExpiryJob();
    server.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Error starting the server:", error);
    process.exit(1);
  }
};

startServer();