import type { Request, Response } from 'express'
import webpush from '../configs/pushnotifactions'

const subscriptions: any = []

const subscribe = async (req: Request, res: Response) => {
    const { subscription } = req.body

    subscriptions.push(subscription)
    console.log(subscriptions)

    res.status(201).json({})
}

const sendNotifacation = async (req: Request, res: Response) => {
    const { notification } = req.body

    console.log(notification)

    subscriptions.forEach((subscription: any) => {
        webpush.sendNotification(subscription, JSON.stringify(notification)).catch((err) => console.error(err))
    })

    res.status(201).json({})
}

export { subscribe, sendNotifacation }
