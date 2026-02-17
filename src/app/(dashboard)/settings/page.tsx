import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { addWarehouse, deleteWarehouse, inviteStaff, deleteInvite } from './actions'
import { Trash2, Plus, Users, Building2 } from 'lucide-react'

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') {
    return (
      <div className="p-4 text-center">
        <h2 className="text-xl font-bold text-red-600">Access Denied</h2>
        <p>Only administrators can access this page.</p>
      </div>
    )
  }

  const { data: warehouses } = await supabase.from('warehouses').select('*')
  const { data: invites } = await supabase.from('user_invites').select('*')
  const { data: profiles } = await supabase.from('profiles').select('*').eq('role', 'staff')

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-gray-800">System Settings</h1>

      {/* Warehouse Management */}
      <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Building2 size={24} /> Warehouse Management
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h3 className="font-medium text-gray-600">Existing Warehouses</h3>
            {warehouses?.map((w: any) => (
              <div key={w.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-200">
                <div>
                  <p className="font-bold text-gray-800">{w.name}</p>
                  <p className="text-xs text-gray-500 uppercase">{w.type} ({w.id})</p>
                </div>
                {w.id !== 'main' && (
                  <form action={deleteWarehouse.bind(null, w.id)}>
                    <button type="submit" className="text-red-400 hover:text-red-600 p-2">
                      <Trash2 size={18} />
                    </button>
                  </form>
                )}
              </div>
            ))}
          </div>

          <div className="bg-blue-50 p-4 rounded-lg">
            <h3 className="font-bold text-blue-900 mb-3 text-sm">Add New Warehouse</h3>
            <form action={addWarehouse} className="flex flex-col gap-3">
              <div>
                <label className="text-xs text-gray-500 block mb-1">Name</label>
                <input 
                  name="name"
                  type="text" 
                  className="w-full p-2 border rounded text-sm" 
                  placeholder="e.g. East Station"
                  required
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 block mb-1">Type</label>
                <select name="type" className="w-full p-2 border rounded text-sm">
                  <option value="staging">Staging</option>
                  <option value="primary">Primary</option>
                </select>
              </div>
              <button 
                type="submit"
                className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 flex items-center justify-center gap-2"
              >
                <Plus size={16} /> Add
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Staff Invitation */}
      <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Users size={24} /> Staff Management
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-6">
            <div>
              <h3 className="font-medium text-gray-600 mb-2">Pending Invites</h3>
              <div className="space-y-2">
                {invites?.length === 0 ? <p className="text-sm text-gray-400 italic">No pending invites</p> : 
                  invites?.map((invite: any) => (
                    <div key={invite.email} className="flex justify-between items-center p-3 bg-yellow-50 border border-yellow-100 rounded-lg">
                      <div>
                        <p className="font-bold text-gray-800">{invite.email}</p>
                        <p className="text-xs text-gray-500">Assigned: {invite.assigned_warehouse_id}</p>
                      </div>
                      <form action={deleteInvite.bind(null, invite.email)}>
                        <button className="text-red-400 hover:text-red-600"><Trash2 size={16} /></button>
                      </form>
                    </div>
                  ))
                }
              </div>
            </div>

            <div>
              <h3 className="font-medium text-gray-600 mb-2">Active Staff</h3>
              <div className="space-y-2">
                {profiles?.map((p: any) => (
                  <div key={p.id} className="p-3 bg-green-50 border border-green-100 rounded-lg">
                    <p className="font-bold text-gray-800">{p.email}</p>
                    <p className="text-xs text-gray-500">Warehouse: {p.assigned_warehouse_id || 'None'}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 h-fit">
            <h3 className="font-bold text-gray-900 mb-4">Invite New Staff</h3>
            <form action={inviteStaff} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                <input 
                  type="email" 
                  name="email"
                  className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="staff@example.com"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Assign Warehouse</label>
                <select name="warehouseId" className="w-full p-2.5 border border-gray-300 rounded-lg bg-white" required>
                  <option value="">Select Warehouse...</option>
                  {warehouses?.map((w: any) => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>

              <div className="pt-2">
                <button type="submit" className="w-full py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700">
                  Send Invitation
                </button>
                <p className="text-xs text-gray-500 mt-2 text-center">
                  User will be auto-assigned 'Staff' role upon signing up with this email.
                </p>
              </div>
            </form>
          </div>
        </div>
      </section>
    </div>
  )
}
