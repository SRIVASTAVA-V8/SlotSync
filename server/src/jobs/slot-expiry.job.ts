import cron from 'node-cron';
import { expirePastSlots } from '../modules/slots/slot-expiry.service.js';

export const startSlotExpiryJob = () => {
  const runExpiry = async () => {
    try {
      const expiredCount = await expirePastSlots();

      if (expiredCount > 0) {
        console.log(
          `Slot expiry job: ${expiredCount} slots marked unavailable`
        );
      }
    } catch (error) {
      console.error('Slot expiry job failed:', error);
    }
  };

  void runExpiry();

  cron.schedule('* * * * *', () => {
    void runExpiry();
  });

  console.log('Slot expiry job scheduled');
};
