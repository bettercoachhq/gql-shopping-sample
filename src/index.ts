import 'reflect-metadata'
import http from 'node:http'
import { ApolloServer } from '@apollo/server'
import { expressMiddleware } from '@apollo/server/express4'
import { ApolloServerPluginDrainHttpServer } from '@apollo/server/plugin/drainHttpServer'
import bodyParser from 'body-parser'
import MongoStore from 'connect-mongo'
import cors from 'cors'
//import passport from 'passport'
import express from 'express'
import session from 'express-session'
//import session from 'express-session'
//import MongoStore from 'connect-mongo'
import helmet from 'helmet'
import passport from 'passport'
import { loadCountiesCache } from './cachedata/counties'
import connectDB from './configs/mongo'
import schema from './graphql/schema'
import { uploadRoute } from './routes'
// import passportInit from './configs/passport'
import authRouter from './routes/authRouter'
import messageRouter from './routes/messagesRouter'
import notifacationRouter from './routes/notifcationsRouter'
import initializeChatSocket from './sockets/socket'
import type ShopiContext from './types/context'
import {
    //BASE_DOMAIN,
    //FE_URL,
    //BASE_DOMAIN,
    //FE_URL,
    MONGODB_URI,
    //NODE_ENV,
    PORT,
    SESSION_SECRET
    // SESSION_SECRET,
} from './utils/Secret'
//import passportInit from './configs/passport'
//import MongoStore from 'connect-mongo'

const app = express()
app.use(helmet())

const httpServer = http.createServer(app)
const port = PORT ?? 4000

const server = new ApolloServer<ShopiContext>({
    schema,
    introspection: process.env.NODE_ENV! !== 'production',
    includeStacktraceInErrorResponses: process.env.NODE_ENV! !== 'production',
    plugins: [ApolloServerPluginDrainHttpServer({ httpServer })]
})

await server.start()
// Initialize Passport and restore authentication state, if any, from the session.
// passportInit(passport)

/* const corsOptions = {
  origin: [FE_URL, BASE_DOMAIN],
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
  credentials: true,
} */

app.use(
    session({
        secret: SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        store: MongoStore.create({
            mongoUrl: MONGODB_URI,
            ttl: 365 * 24 * 60 * 60 // 365 days
        }),
        cookie: {
            httpOnly: process.env.NODE_ENV === 'development',
            secure: process.env.NODE_ENV === 'development', // Secure cookie for HTTPS in production
            maxAge: 365 * 24 * 60 * 60 * 1000, // 1 year
            sameSite: 'lax' // Set SameSite to Lax
        },
        unset: 'destroy'
    })
)

app.use(passport.initialize())
app.use(passport.session())

app.use(bodyParser.json())
app.use(cors())
app.use('/upload', uploadRoute)
app.use('/message', messageRouter)
app.use('/notifacation', notifacationRouter)
app.use('/auth', authRouter)

app.use(
    '/graphql',
    expressMiddleware(server, {
        context: async ({ req, res }) => {
            return {
                req,
                res,
                authorization: req?.headers?.authorization
            }
        }
    })
)

await new Promise<void>((resolve) => httpServer.listen({ port }, resolve))
    .then(async () => {
        initializeChatSocket(httpServer)
        await connectDB()
        await loadCountiesCache()
        console.log(`Counties cached`)
    })
    .catch(async (e) => {
        console.error(e)
        process.exit(1)
    })

console.log(`🚀 Server ready at http://localhost:${port}`)
