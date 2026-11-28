import { Notification } from '../models/Notification.js';

export async function createNotification({ recipientId, recipientEmail, message, snippetId = null }) {
  try {
    const notification = await Notification.create({
      recipient: recipientId,
      message,
      snippet: snippetId,
    });

    // Mock email notification logger
    console.log(`\n📧 [MOCK EMAIL] To: ${recipientEmail || recipientId}`);
    console.log(`   Message: ${message}\n`);

    return notification;
  } catch (err) {
    console.error('Notification error:', err.message);
  }
}
