// Sends the changes queued while offline
import apiClient from './apiClient';
import { getUserFromStorage } from './auth';
import { getPendingOperations, removeFromQueue, updateOperationStatus, PendingOperation } from './offlineQueue';
import { isOnline } from './offlineStorage';

// Answers that say nothing about the change itself, so it is worth sending again
const RETRY_LATER_STATUSES = [401, 408, 429, 502, 503, 504];

const send = ({ type, endpoint, data }: PendingOperation) => {
  switch (type) {
    case 'CREATE':
      return apiClient.post(endpoint, data);
    case 'UPDATE':
      return apiClient.patch(endpoint, data);
    case 'DELETE':
      return apiClient.delete(endpoint);
  }
};

const sendPendingOperations = async () => {
  const operations = await getPendingOperations();
  let successful = 0;
  let failed = 0;

  for (const operation of operations) {
    // Another tab can switch accounts while a long queue is being sent
    if (getUserFromStorage()?._id !== operation.userId) break;

    try {
      await send(operation);
      await removeFromQueue(operation.id);
      successful++;
    } catch (error: any) {
      const response = error.response;
      if (!response || RETRY_LATER_STATUSES.includes(response.status)) break;

      const message = String(response.data?.message || error.message);
      await updateOperationStatus(operation.id, 'failed', message);
      failed++;
    }
  }

  const stoppedEarly = successful + failed < operations.length;
  return { successful, failed, stoppedEarly };
};

export const syncQueue = async (): Promise<void> => {
  // Without a token every request answers 401, which reloads /login in a loop
  if (!isOnline() || !localStorage.getItem('token')) return;

  // One run at a time, so two open tabs do not send the same change
  const result = await navigator.locks.request('offline-sync', { ifAvailable: true }, async (lock) =>
    lock ? sendPendingOperations() : undefined
  );
  if (!result) return;

  if (result.successful > 0) {
    alert('✅ Synced ' + result.successful + ' operations!');
  }
  if (result.failed > 0) {
    alert('⚠️ ' + result.failed + ' operations failed');
  }
  // Show what was just sent; a run that stopped early may have no network to reload with
  if (result.successful > 0 && !result.stoppedEarly) {
    window.location.reload();
  }
};
