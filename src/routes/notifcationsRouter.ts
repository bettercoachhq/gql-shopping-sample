import express, { type Router } from 'express'
import { sendNotifacation, subscribe } from '../controllers/notifacationsController'

const notifacationRouter: Router = express.Router()

notifacationRouter.post('/subscribe', subscribe)
notifacationRouter.post('/sendNotification', sendNotifacation)

export default notifacationRouter
