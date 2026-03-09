import type { NextFunction, Request, Response } from 'express'
import type { PassportStatic } from 'passport'

import bcrypt from 'bcrypt'
import { type Profile as GoogleProfile, Strategy as GoogleStrategy } from 'passport-google-oauth20'
import { Strategy as LocalStrategy } from 'passport-local'
import UserModel, { type User } from '../entities/User'
import { role } from '../types/enums'
import { API_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } from '../utils/Secret'

interface Config {
    GOOGLE_CLIENT_ID: string
    GOOGLE_CLIENT_SECRET: string
}

export default function passportInit(passport: PassportStatic): void {
    const config: Config = {
        GOOGLE_CLIENT_ID,
        GOOGLE_CLIENT_SECRET
    }

    const GoogleAuthOptions = {
        callbackURL: `${API_URL}/auth/google/callback`,
        clientID: config.GOOGLE_CLIENT_ID,
        clientSecret: config.GOOGLE_CLIENT_SECRET
    }

    const googleVerify = async (
        _accessToken: string,
        _refreshToken: string,
        profile: GoogleProfile,
        done: (error: any, user?: any) => void
    ) => {
        try {
            const newUser: User = {
                profileId: profile.id,
                provider: profile.provider,
                displayName: profile.displayName,
                image: profile.photos?.[0].value,
                email: profile.emails?.[0]?.value,
                roles: [role.USER]
            }

            let user = await UserModel.findOne({ profileId: profile.id })

            if (user) {
                done(null, user)
            } else {
                user = await UserModel.create(newUser)
                done(null, user)
            }
        } catch (err) {
            console.error(err)
            done(err)
        }
    }

    passport.use(new GoogleStrategy(GoogleAuthOptions, googleVerify))

    passport.use(
        new LocalStrategy(
            {
                usernameField: 'email',
                passwordField: 'password'
            },
            async (email: string, password: string, done) => {
                try {
                    const user = await UserModel.findOne({ email })

                    if (!user) {
                        return done(null, false, { message: 'Incorrect email or password.' })
                    }

                    const isMatch = await bcrypt.compare(password, user?.password as string)

                    if (!isMatch) {
                        return done(null, false, { message: 'Incorrect email or password.' })
                    }

                    return done(null, user)
                } catch (err) {
                    return done(err)
                }
            }
        )
    )

    passport.serializeUser((user: any, done) => {
        done(null, user?.id)
    })

    passport.deserializeUser(async (id: string, done) => {
        try {
            const user = await UserModel.findById(id)
            done(null, user)
        } catch (err) {
            console.error(err)
            done(err)
        }
    })
}

/**
 * Login Required middleware.
 */
export const isAuthenticated = (req: Request, res: Response, next: NextFunction) => {
    if (req.isAuthenticated()) {
        return next()
    }
    res.redirect('/login')
}

/* export const isAuthorized = (req: Request, res: Response, next: NextFunction) => {
  const provider = req.path.split('/').slice(-1)[0]

  const user = req.user as UserDocument
  if (find(user?.tokens, { kind: provider })) {
    next()
  } else {
    res.redirect(`/auth/${provider}`)
  }
} */
