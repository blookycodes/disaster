import { agentTrace, incident, metrics, zones } from '@/lib/tamilnadu'

export const dynamic = 'force-dynamic'

export async function GET() {
  return Response.json({ incident, metrics, zones, agents: agentTrace, scope: 'Tamil Nadu only', dataLabel: 'Synthetic demonstration data' })
}
