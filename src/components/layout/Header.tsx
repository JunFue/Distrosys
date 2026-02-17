'use client'

import { Menu } from 'lucide-react'

interface HeaderProps {
  onMenuClick: () => void
}

export default function Header({ onMenuClick }: HeaderProps) {
  return (
    <header className="md:hidden bg-white p-4 shadow-sm flex justify-between items-center sticky top-0 z-40">
      <h1 className="font-bold text-gray-800">Distribution System</h1>
      <button onClick={onMenuClick} className="text-gray-600 hover:text-gray-900">
        <Menu size={24} />
      </button>
    </header>
  )
}
