'use client'

import { FamilyIcon } from '@/components/DivinationIcons'
import { useDivination } from '../DivinationContext'
import { T, inputCls, labelCls, relationPresets } from '../constants'

/**
 * "Reading For" selector (self / family member) for bazi & ziwei. Shown to
 * everyone; for signed-out users the family list is simply empty and the
 * auth check happens on submit.
 */
export default function TargetPersonSelect() {
  const {
    lang,
    targetType, setTargetType,
    selectedMemberId, handleMemberSelect, familyMembers,
    newMemberRelation, setNewMemberRelation,
    newMemberRelationDetail, setNewMemberRelationDetail,
    newMemberName, setNewMemberName,
    selfProfileRef, setForm, setBirthLat, setBirthLng, setSelectedMemberId,
  } = useDivination()

  return (
    <div className="space-y-3.5 pb-4 border-b border-gold/15">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <span className="text-gold text-xs sm:text-sm font-serif font-medium tracking-wider flex items-center gap-1.5">
          <FamilyIcon className="w-3.5 h-3.5 text-gold" />
          <span>{T(lang, '預測對象', 'Reading For')}</span>
        </span>
        <div className="inline-flex p-0.5 rounded-xl bg-elevated/70 border border-gold/20">
          <button
            type="button"
            onClick={() => {
              setTargetType('self')
              setSelectedMemberId('')
              if (selfProfileRef.current) {
                const { birthLat: sLat, birthLng: sLng, ...rest } = selfProfileRef.current
                setForm(f => ({ ...f, ...rest }))
                setBirthLat(sLat)
                setBirthLng(sLng)
              }
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-serif font-medium transition-all cursor-pointer ${
              targetType === 'self'
                ? 'bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] shadow-sm'
                : 'text-foreground/65 hover:text-foreground'
            }`}
          >
            {T(lang, '自己', 'Myself')}
          </button>
          <button
            type="button"
            onClick={() => setTargetType('family')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-serif font-medium transition-all cursor-pointer ${
              targetType === 'family'
                ? 'bg-[#261a0b] text-[#faf8f0] dark:bg-gold dark:text-[#191205] shadow-sm'
                : 'text-foreground/65 hover:text-foreground'
            }`}
          >
            {T(lang, '他人', 'Someone Else')}
          </button>
        </div>
      </div>

      {targetType === 'family' && (
        <div className="space-y-3 mt-3">
          <div>
            <label className={labelCls}>{T(lang, '選擇家庭成員', 'Select Family Member')}</label>
            <select
              className={inputCls}
              value={selectedMemberId}
              onChange={e => handleMemberSelect(e.target.value)}
              required
            >
              <option value="">{T(lang, '請選擇', 'Select')}</option>
              {familyMembers.map(m => {
                const rel = relationPresets.find(r => r.value === m.relation)
                return (
                  <option key={m.id} value={m.id}>
                    {rel ? T(lang, rel.zh, rel.en) : m.relation}
                    {m.name ? ` - ${m.name}` : ''}
                  </option>
                )
              })}
              <option value="__new__">{T(lang, '+ 新增家庭成員', '+ Add New Member')}</option>
            </select>
          </div>

          {selectedMemberId === '__new__' && (
            <div className="space-y-3 border-t border-gold/10 pt-3">
              <div>
                <label className={labelCls}>{T(lang, '關係', 'Relationship')}</label>
                <select
                  className={inputCls}
                  value={newMemberRelation}
                  onChange={e => setNewMemberRelation(e.target.value)}
                  required
                >
                  <option value="">{T(lang, '請選擇', 'Select')}</option>
                  {relationPresets.map(r => (
                    <option key={r.value} value={r.value}>
                      {T(lang, `${r.zh} (${r.en})`, r.en)}
                    </option>
                  ))}
                </select>
              </div>
              {newMemberRelation === 'other' && (
                <div>
                  <label className={labelCls}>
                    {T(lang, '具體關係', 'Specific Relationship')}
                    <span className="text-red-400 ml-1">*</span>
                  </label>
                  <input
                    type="text"
                    className={inputCls}
                    value={newMemberRelationDetail}
                    onChange={e => setNewMemberRelationDetail(e.target.value)}
                    placeholder={T(lang, '例：岳父、合作夥伴', 'e.g. father-in-law, business partner')}
                    required
                  />
                </div>
              )}
              <div>
                <label className={labelCls}>{T(lang, '姓名（可選）', 'Name (optional)')}</label>
                <input
                  type="text"
                  className={inputCls}
                  value={newMemberName}
                  onChange={e => setNewMemberName(e.target.value)}
                  placeholder={T(lang, '例：張某', 'e.g. John')}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
