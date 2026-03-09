import type { BaseContext } from '@apollo/server'
import type { Request, Response } from 'express'

interface ShopiContext extends BaseContext {
    req: Request
    res: Response
    authorization?: string
}

export default ShopiContext
