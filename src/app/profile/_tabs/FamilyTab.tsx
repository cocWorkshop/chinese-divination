'use client'

import { useState, useMemo } from 'react'
import { useLang } from '@/components/LanguageContext'
import toast from 'react-hot-toast'
import FamilyDrawer, { type FamilyMemberData } from '../_components/FamilyDrawer'
import { T } from '@/lib/i18n'

const PAGE_SIZE = 5

const relationLabels: Record<string, { zh: string; en: string }> = {
  spouse: { zh: '配偶', en: 'Spouse' },
  father: { zh: '父親', en: 'Father' },
  mother: { zh: '母親', en: 'Mother' },
  son: { zh: '兒子', en: 'Son' },
  daughter: { zh: '女兒', en: 'Daughter' },
  brother: { zh: '兄弟', en: 'Brother' },
  sister: { zh: '姐妹', en: 'Sister' },
  friend: { zh: '朋友', en: 'Friend' },
  other: { zh: '其他', en: 'Other' },
}

interface Props {
  members: FamilyMemberData[]
  onMembersChange: (members: FamilyMemberData[]) => void
}

export default function FamilyTab({ members, onMembersChange }: Props) {
  const { lang } = useLang()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingMember, setEditingMember] = useState<FamilyMemberData | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    if (!search.trim()) return members
    const q = search.toLowerCase()
    return members.filter(m => {
      const label = relationLabels[m.relation]
      const searchable = [m.name, m.relation, m.relationDetail, label?.zh, label?.en].filter(Boolean).join(' ').toLowerCase()
      return searchable.includes(q)
    })
  }, [members, search])

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)

  const handleAdd = () => {
    setEditingMember(null)
    setDrawerOpen(true)
  }

  const handleEdit = (m: FamilyMemberData) => {
    setEditingMember(m)
    setDrawerOpen(true)
  }

  const handleSave = async (data: FamilyMemberData) => {
    const isEdit = !!data.id
    try {
      const res = await fetch('/api/family-members', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) throw new Error()
      const result = await res.json()
      if (isEdit) {
        onMembersChange(members.map(m => m.id === data.id ? { ...data, ...result.member } : m))
      } else {
        onMembersChange([...members, result.member])
      }
      toast.success(T(lang, isEdit ? '已更新' : '已新增', isEdit ? 'Updated' : 'Added'))
    } catch {
      toast.error(T(lang, '操作失敗', 'Operation failed'))
    }
  }

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch('/api/family-members', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      if (!res.ok) throw new Error()
      onMembersChange(members.filter(m => m.id !== id))
      toast.success(T(lang, '已刪除', 'Deleted'))
      setConfirmDeleteId(null)
    } catch {
      toast.error(T(lang, '刪除失敗', 'Delete failed'))
    }
  }

  return (
    <>
      <div className="oriental-sanctuary-card divide-y divide-gold/15">
        {/* Header Row */}
        <div className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-serif text-foreground font-medium">
              {T(lang, '家人檔案', 'Family Members')}
            </h2>
            <p className="text-xs text-foreground/60 mt-0.5">
              {T(lang, '保存親友生辰，起盤時可一鍵切換推演。', 'Save family birth details to cast readings for them in one tap.')}
            </p>
          </div>
          <button
            type="button"
            onClick={handleAdd}
            className="px-4 py-2 rounded-xl text-xs sm:text-sm font-serif font-medium bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] hover:opacity-90 transition-opacity cursor-pointer"
          >
            + {T(lang, '新增家人', 'Add Member')}
          </button>
        </div>

        {/* Optional Search Row */}
        {members.length > 3 && (
          <div className="px-5 sm:px-6 py-3">
            <input
              type="search"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(0) }}
              placeholder={T(lang, '搜尋姓名或關係...', 'Search by name or relation...')}
              className="w-full px-3.5 py-2 rounded-xl text-xs sm:text-sm bg-background/60 dark:bg-background/40 border border-gold/20 text-foreground placeholder:text-foreground/45 focus:outline-none focus:border-gold transition-colors"
            />
          </div>
        )}

        {/* Member List */}
        {paged.length === 0 ? (
          <div className="text-center py-10 px-6 text-foreground/55">
            <p className="text-sm font-serif">
              {search.trim()
                ? T(lang, '未找到符合的家人紀錄', 'No matching family members')
                : T(lang, '尚未新增家人檔案', 'No family members yet')}
            </p>
            {!search.trim() && (
              <p className="text-xs text-foreground/45 mt-1">
                {T(lang, '新增親友生辰後，即可在排盤頁直接選取', 'Add members to select them directly in any divination form')}
              </p>
            )}
          </div>
        ) : (
          <div className="divide-y divide-gold/15">
            {paged.map(m => {
              const label = relationLabels[m.relation]
              const relText = m.relationDetail || (label ? T(lang, label.zh, label.en) : m.relation)
              const genderText = m.gender === 'female' ? T(lang, '女', 'F') : m.gender === 'male' ? T(lang, '男', 'M') : null
              const birthSummary = [m.birthDate, m.birthTime, m.birthPlace, genderText].filter(Boolean).join(' · ')

              return (
                <div key={m.id} className="px-5 sm:px-6 py-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-serif px-2 py-0.5 rounded-full bg-gold/10 text-gold border border-gold/25">
                        {relText}
                      </span>
                      {m.name && (
                        <span className="text-sm font-serif font-medium text-foreground truncate">
                          {m.name}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-foreground/55 mt-1 truncate">
                      {birthSummary || T(lang, '未填寫生辰', 'No birth details')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEdit(m)}
                      className="px-3 py-1.5 rounded-lg text-xs font-serif border border-gold/25 text-foreground/80 hover:border-gold hover:text-gold transition-colors cursor-pointer"
                    >
                      {T(lang, '編輯', 'Edit')}
                    </button>
                    {confirmDeleteId === m.id ? (
                      <div className="flex items-center gap-1.5 text-xs">
                        <button
                          type="button"
                          onClick={() => handleDelete(m.id!)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-serif cursor-pointer"
                        >
                          {T(lang, '確認', 'Delete')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 text-foreground/60 hover:text-foreground font-serif cursor-pointer"
                        >
                          {T(lang, '取消', 'Cancel')}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(m.id!)}
                        className="px-3 py-1.5 rounded-lg text-xs font-serif border border-rose-500/25 text-rose-700 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        {T(lang, '刪除', 'Delete')}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-5 py-3 flex items-center justify-center gap-3 text-xs text-foreground/60">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage(p => p - 1)}
              className="px-2.5 py-1 rounded-lg border border-gold/20 hover:border-gold hover:text-gold disabled:opacity-30 cursor-pointer"
            >
              ←
            </button>
            <span className="font-mono tabular-nums">{page + 1} / {totalPages}</span>
            <button
              type="button"
              disabled={page >= totalPages - 1}
              onClick={() => setPage(p => p + 1)}
              className="px-2.5 py-1 rounded-lg border border-gold/20 hover:border-gold hover:text-gold disabled:opacity-30 cursor-pointer"
            >
              →
            </button>
          </div>
        )}
      </div>

      <FamilyDrawer
        open={drawerOpen}
        member={editingMember}
        onClose={() => setDrawerOpen(false)}
        onSave={handleSave}
      />
    </>
  )
}
