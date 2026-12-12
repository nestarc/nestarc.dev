import { handleRequest } from '../../support-server/index.js'

export function onRequest({ request, env }) {
  return handleRequest(request, env)
}
