import bcrypt from 'bcrypt'
import type { Request, Response } from 'express'
import UserModel from '../entities/User'
import { role } from '../types/enums'

export const createUser = async (req: Request, res: Response): Promise<any> => {
    const { email, password } = req.body

    try {
        const existingUser = await UserModel.findOne({ email })
        if (existingUser) {
            return res.status(200).json({ status: 409, message: 'Email already exists', data: null })
        }

        const hashedPassword = await bcrypt.hash(password, 10)

        const generateDisplayName = (email: string): string => {
            const emailNamePart = email.split('@')[0]
            return emailNamePart
        }

        const displayName = generateDisplayName(email as string)

        const user = await UserModel.create({
            displayName: displayName,
            email,
            password: hashedPassword,
            roles: [role.USER],
            provider: 'username&password',
            tileDisplay: ''
        })

        req.login(user, (err: any) => {
            if (err) {
                return res.status(500).json({ status: 500, message: 'Registration failed', data: null })
            }
            return res.status(201).json({ status: 201, message: 'User registered successfully', data: user })
        })
    } catch (error: any) {
        console.log(error)
        return res.status(500).json({
            status: 500,
            message: 'Internal server error',
            data: error?.message
        })
    }
}
