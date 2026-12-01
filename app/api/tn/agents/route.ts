import { agentTrace } from '@/lib/tamilnadu'

export async function GET() {
  return Response.json({ orchestrator: 'Tamil Nadu Incident Commander', mode: 'deterministic offline demo', agents: agentTrace })
}
