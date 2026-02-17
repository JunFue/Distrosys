'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  LayoutDashboard, 
  Package, 
  Truck, 
  Users, 
  DollarSign, 
  Settings,
  ShoppingBag,
  LogOut,
  X 
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'

interface SidebarProps {
  user: any
  role: string
  warehouseId: string | null
  isOpen: boolean
  onClose: () => void
}

export default function Sidebar({ user, role, warehouseId, isOpen, onClose }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const navItems = [
    { href: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'staff'] },
    { href: '/inventory', label: 'Inventory', icon: Package, roles: ['admin', 'staff'] },
    { href: '/purchases', label: 'Purchases', icon: ShoppingBag, roles: ['admin'] },
    { href: '/sales', label: 'Record Delivery', icon: Truck, roles: ['admin', 'staff'] },
    { href: '/collections', label: 'Collections', icon: DollarSign, roles: ['admin', 'staff'] },
    { href: '/settings', label: 'Settings', icon: Settings, roles: ['admin'] },
  ]

  // Filter items based on role
  const filteredNavItems = navItems.filter(item => item.roles.includes(role))

  return (
    <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white transform transition-transform duration-200 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 md:relative flex flex-col`}>
      <div className="p-6 border-b border-slate-800 flex justify-between items-center">
        <h1 className="text-xl font-bold tracking-wider">DISTRO<span className="text-blue-400">SYS</span></h1>
        <button className="md:hidden" onClick={onClose}><X size={24} /></button>
      </div>
      
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {filteredNavItems.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link 
              key={item.href} 
              href={item.href}
              onClick={() => { if (window.innerWidth < 768) onClose() }}
              className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${isActive ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
            >
              <item.icon size={20} />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      <div className="p-6 border-t border-slate-800">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center">
            <Users size={20} />
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-medium truncate">{user.email}</p>
            <p className="text-xs text-slate-500 capitalize">{role} {warehouseId ? `(${warehouseId})` : ''}</p>
          </div>
        </div>
        <button 
          onClick={handleLogout} 
          className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded bg-slate-800 hover:bg-red-600 transition-colors text-xs font-medium"
        >
          <LogOut size={14} /> Sign Out
        </button>
      </div>
    </aside>
  )
}
