export interface JwtPayload {
  userId: string
  email: string
}

// Augment @fastify/jwt to type request.user as JwtPayload
declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: JwtPayload
    user: JwtPayload
  }
}
