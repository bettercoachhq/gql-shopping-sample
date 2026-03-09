import type { Request, Response } from 'express'
import type { CreateMessagePayload, GetMessagePayload } from '../domain/messages/dto'
import { MessageService } from '../services/MessagesService'
import { Container } from '../utils/DIContainer'

const messagesService = Container.get(MessageService)

const sendUserMessage = async (req: Request, res: Response) => {
    const { to, from, message, product } = req.body

    const payload: CreateMessagePayload = {
        message,
        sender: from,
        users: [to, from],
        product
    }

    const messageRes = await messagesService.sendMessage(payload)

    if (!messageRes) {
        res.status(200).json({
            status: 'failure',
            data: messageRes,
            code: 500
        })
    }

    res.status(200).json({
        status: 'success',
        data: 'message created',
        code: 200
    })
}

const getUserMessages = async (req: Request, res: Response) => {
    const to = req.query.to as string
    const from = req.query.from as string

    const payload: GetMessagePayload = {
        to,
        from
    }

    const messageRes = await messagesService.getUserMessages(payload)

    if (!messageRes) {
        res.status(200).json({
            status: 'failure',
            data: null,
            code: 500
        })
    }

    res.status(200).json({
        status: 'success',
        data: messageRes
    })
}

/* const getUserChatList = async (req: Request, res: Response) => {
  const userId = req.query.userId as string

  const messageRes = await messagesService.getUserChatList(userId)

  if (!messageRes) {
    res.status(200).json({
      status: 'failure',
      data: null,
      code: 500,
    })
  }

  res.status(200).json({
    status: 'success',
    data: messageRes,
  })
}
 */
const markAsRead = async (req: Request, res: Response) => {
    const from = req.body.from as string
    const to = req.body.to as string

    const messageRes = await messagesService.markAsRead(from, to)

    if (!messageRes) {
        res.status(200).json({
            status: 'failure',
            data: null,
            code: 500
        })
    }

    res.status(200).json({
        status: 'success',
        data: messageRes
    })
}

export { sendUserMessage, getUserMessages, markAsRead }
