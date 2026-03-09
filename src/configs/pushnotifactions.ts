// pushConfig.ts

import webpush from 'web-push'
import { VAPID_PRIVATE_KEY, VAPID_PUBLIC_KEY } from '../utils/Secret'

// Your VAPID keys

// Set VAPID keys
webpush.setVapidDetails('mailto:emmamwas99@gmail.com', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY)

// Export webpush for use in other modules
export default webpush
