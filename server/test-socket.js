
import { io } from 'socket.io-client';

const SERVER_URL = 'http://localhost:5000';

const SERVICE_ID = '6b3225512c6297c6425851ef';

// Socket A joins the service room.
const socketA = io(SERVER_URL);

// Socket B joins the same service room.
const socketB = io(SERVER_URL);

// Socket C connects but does NOT join any service room.
const socketC = io(SERVER_URL);

socketA.on('connect', () => {
  console.log('Socket A connected:', socketA.id);
  socketA.emit('service:join', SERVICE_ID);
});

socketB.on('connect', () => {
  console.log('Socket B connected:', socketB.id);
  socketB.emit('service:join', SERVICE_ID);
});

socketC.on('connect', () => {
  console.log('Socket C connected:', socketC.id);
  console.log('Socket C has not joined any service room.');
});

const events = [
  'slot:booked',
  'slot:released',
  'slot:unavailable',
];

for (const event of events) {
  socketA.on(event, (data) => {
    console.log(`Socket A received ${event}:`, data);
  });

  socketB.on(event, (data) => {
    console.log(`Socket B received ${event}:`, data);
  });

  socketC.on(event, (data) => {
    console.error(
      `FAIL: Socket C unexpectedly received ${event}:`,
      data
    );
  });
}
