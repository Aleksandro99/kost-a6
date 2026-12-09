import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { BellAlertIcon, XMarkIcon } from '@heroicons/react/24/solid'
import { supabase } from '../supabaseClient'

interface Notif {
  id: number
  title: string
  detail: string | null
  created_at: string
}

const SEEN_KEY = 'kost_notif_seen'
const MAX_AGE_DAYS = 14 // notifikasi lama otomatis tidak ditampilkan

const getSeen = () => {
  try {
    return parseInt(localStorage.getItem(SEEN_KEY) || '0') || 0
  } catch {
    return 0
  }
}
const setSeen = (id: number) => {
  try {
    localStorage.setItem(SEEN_KEY, String(id))
  } catch {
    /* abaikan */
  }
}

// Banner notifikasi di bagian atas dashboard penyewa:
// muncul saat admin menambah aturan tata tertib baru.
export default function NotifAturan() {
  const location = useLocation()
  const [notif, setNotif] = useState<Notif | null>(null)

  const fetchLatest = useCallback(async () => {
    const since = new Date(Date.now() - MAX_AGE_DAYS * 86400000).toISOString()
    const { data, error } = await supabase
      .from('kost_notifications')
      .select('id, title, detail, created_at')
      .eq('type', 'aturan')
      .gte('created_at', since)
      .order('id', { ascending: false })
      .limit(1)
    if (error) return // tabel belum dibuat / tidak ada akses: banner tidak ditampilkan
    const latest = (data?.[0] as Notif | undefined) || null
    setNotif(latest && latest.id > getSeen() ? latest : null)
  }, [])

  // Ambil ulang tiap pindah halaman (dan saat tab kembali aktif)
  useEffect(() => {
    fetchLatest()
  }, [fetchLatest, location.pathname])

  useEffect(() => {
    const onFocus = () => fetchLatest()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [fetchLatest])

  // Setelah penyewa membuka halaman Tata Tertib, notifikasi dianggap sudah dibaca
  useEffect(() => {
    if (location.pathname === '/peraturan' && notif) {
      setSeen(notif.id)
      setNotif(null)
    }
  }, [location.pathname, notif])

  if (!notif) return null

  return (
    <div className="print:hidden bg-amber-50 border border-amber-300 rounded-2xl p-3 md:p-4 mb-4 flex items-start gap-3 shadow-sm animate-in fade-in">
      <BellAlertIcon className="w-6 h-6 text-amber-500 shrink-0 mt-0.5 animate-pulse" />
      <Link to="/peraturan" className="flex-1 min-w-0">
        <p className="font-extrabold text-amber-800 text-sm md:text-base">Penambahan aturan tata tertib</p>
        {notif.detail && <p className="text-xs md:text-sm text-amber-700 mt-0.5 line-clamp-2">“{notif.detail}”</p>}
        <p className="text-[11px] text-amber-600 font-bold mt-1 underline">Lihat Tata Tertib</p>
      </Link>
      <button
        onClick={() => {
          setSeen(notif.id)
          setNotif(null)
        }}
        title="Tutup"
        className="text-amber-400 hover:text-amber-700 p-1 rounded-full hover:bg-amber-100 transition shrink-0"
      >
        <XMarkIcon className="w-5 h-5" />
      </button>
    </div>
  )
}
