import { Server } from 'socket.io';
import type { Server as HttpServer } from 'http';
import mongoose from 'mongoose';

let io: Server | null = null;

const getServiceRoom = (serviceId: string) =>
  `service:${serviceId}`;

export const initializeSocket = (httpServer: HttpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

  // A client joins the room for the service it is viewing.
    socket.on('service:join', (serviceId: string) => {
      if (!mongoose.isValidObjectId(serviceId)) {
        return;
      }

      socket.join(getServiceRoom(serviceId));
    });

    // A client leaves the room when it stops viewing that service.
    socket.on('service:leave', (serviceId: string) => {
      if (!mongoose.isValidObjectId(serviceId)) {
        return;
      }

      socket.leave(getServiceRoom(serviceId));
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};

type SlotEvent =
  | 'slot:booked'
  | 'slot:released'
  | 'slot:unavailable';

type SlotStatus = 'booked' | 'available' | 'unavailable';

export const emitSlotUpdate = (
  event: SlotEvent,
  serviceId: string,
  slotId: string,
  status: SlotStatus
) => {
  if (!io) {
    console.warn('Socket.io is not initialized. Event not emitted.');
    return;
  }

  io.to(getServiceRoom(serviceId)).emit(event, {
    serviceId,
    slotId,
    status,
  });
};