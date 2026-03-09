import express, { type Router } from 'express'
import {
    // getUserChatList,
    getUserMessages,
    markAsRead,
    sendUserMessage
} from '../controllers/messages'

const messageRouter: Router = express.Router()

messageRouter.post('/sendmessage', sendUserMessage)
messageRouter.get('/getusermessages', getUserMessages)
// messageRouter.get('/getuserschatlist', getUserChatList)
messageRouter.post('/markAsRead', markAsRead)

export default messageRouter
