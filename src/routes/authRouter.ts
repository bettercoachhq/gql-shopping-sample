import express, { type Router, type Request, type Response, type NextFunction } from 'express'
import { check, validationResult } from 'express-validator'
import passport from 'passport'
import { createUser } from '../controllers/auth'
import type { User } from '../domain/users/User'
import { ShopModel } from '../entities/Shop'
import { FE_URL } from '../utils/Secret'

const authRouter: Router = express.Router()

let originalUrl: string | null = null

const getQueryDataFromString = (str: string): string | null => {
    const queryIndex = str.indexOf('?')
    return queryIndex === -1 ? null : str.substring(queryIndex + 1)
}

const storeOriginalUrl = (req: Request, _res: Response, next: NextFunction) => {
    originalUrl = getQueryDataFromString(req.originalUrl)
    next()
}

authRouter.get('/google', storeOriginalUrl, passport.authenticate('google', { scope: ['profile', 'email'] }))

authRouter.get(
    '/google/callback',
    passport.authenticate('google', {
        failureRedirect: `${FE_URL}/auth`
    }),
    (_req: Request, res: Response) => {
        const redirectUrl = originalUrl ? `${FE_URL}/${originalUrl}` : FE_URL
        res.redirect(redirectUrl ?? '/')
        /// res.redirect(FE_URL)
    }
)
/* authRouter.post(
  '/login',
  //storeOriginalUrl,
  passport.authenticate('local', { failureRedirect: '/auth' }),
  (_req: Request, res: Response) => {
    const redirectUrl = originalUrl ? `${FE_URL}/${originalUrl}` : FE_URL
    res.redirect(redirectUrl ?? '/')
    /// res.redirect(FE_URL)
  },
) */
authRouter.post(
    '/login',
    [
        check('email').isEmail().withMessage('Email is not valid'),
        check('password').isLength({ min: 1 }).withMessage('Password cannot be blank')
    ],
    async (req: Request, res: Response, next: NextFunction): Promise<any> => {
        const errors = validationResult(req)
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() })
        }

        passport.authenticate('local', async (err: any, user: any, info: any) => {
            if (err) {
                return next(err)
            }
            if (!user) {
                return res.status(401).json({ message: info.message })
            }

            try {
                const shop = (await ShopModel.findOne({ owner: user._id })) as User

                if (shop) {
                    user = { ...user, shop: shop } // Spread shop data into user
                }

                const redirectUrl = originalUrl ? `${FE_URL}/${originalUrl}` : FE_URL

                req.login(user, (err: any) => {
                    if (err) {
                        return next(err)
                    }
                    return res.status(200).json({ redirectUrl, message: 'Success! You are logged in.', user })
                })
            } catch (shopError) {
                return next(shopError)
            }
        })(req, res, next)
    }
)

authRouter.post('/register', createUser)

authRouter.get('/user', (req: Request, res: Response) => {
    if (!req.user) {
        return res.status(401).json({ error: 'User not authenticated' })
    }

    const { _id, displayName, image, email } = req.user as any
    return res.status(200).json({ _id, displayName, image, email })
})

/* authRouter.get('/logout', (req: Request, res: Response) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid')
    res.redirect(FE_URL)
  })
}) */

export default authRouter
