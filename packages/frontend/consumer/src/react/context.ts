import { useDopaminitaApp } from '@dopaminita/frontend-core/react';
import { ConsumerApp } from '../di/consumer-app';

/** The product's services, from the same provider `useDopaminitaApp` reads. */
export function useConsumerApp(): ConsumerApp {
  return ConsumerApp.for(useDopaminitaApp());
}
