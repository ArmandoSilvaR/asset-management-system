import * as notificationService from '../services/notification.service.js';

export async function listNotificationsController(req, res) {
  const userId = req.user?.id;
  const userRole = req.user?.role;

  // Run dynamic checks to verify warranties and overdue maintenance and generate fresh notifications
  if (userRole === 'admin' || userRole === 'manager') {
    await notificationService.runAutomaticChecks().catch((err) => {
      console.error('Error running automatic notification checks:', err);
    });
  }

  const notifications = await notificationService.listNotifications(userRole, userId);
  res.json({ data: notifications });
}

export async function readNotificationController(req, res) {
  const userId = req.user?.id;
  const userRole = req.user?.role;
  const id = req.params.id;

  const notification = await notificationService.markAsRead(id, userId, userRole);
  if (!notification) {
    const err = new Error('Notification not found');
    err.statusCode = 404;
    throw err;
  }

  res.json({ data: notification });
}

export async function readAllNotificationsController(req, res) {
  const userId = req.user?.id;
  const userRole = req.user?.role;

  await notificationService.markAllAsRead(userId, userRole);
  res.json({ data: { success: true } });
}

export async function deleteNotificationController(req, res) {
  const userId = req.user?.id;
  const userRole = req.user?.role;
  const id = req.params.id;

  const ok = await notificationService.deleteNotification(id, userId, userRole);
  if (!ok) {
    const err = new Error('Notification not found');
    err.statusCode = 404;
    throw err;
  }

  res.status(204).send();
}
