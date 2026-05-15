// 只查 orders 表结构和数据
const { createClient } = require('@supabase/supabase-js')
const fs = require('fs')
const path = require('path')

const envText = fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8')
const env = {}
envText.split(/\r?\n/).forEach((line) => {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] = m[2].trim()
})

const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)

async function main() {
  console.log('=== orders 表查询 ===')
  const { data, error, count } = await admin
    .from('orders')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .limit(10)

  if (error) {
    console.log('❌ 错误:', error.message)
    return
  }

  console.log(`✓ 表存在，总记录数：${count}`)

  if (data.length === 0) {
    console.log('（暂无订单数据）')
  } else {
    console.log('\n最近订单：')
    data.forEach((o) => {
      console.log(`  ${o.id} | ${o.email} | ${o.tier} | type=${o.type} | ¥${o.real_price} | ${o.status} | ${o.created_at}`)
    })
  }

  // 测一下唯一约束是否生效：插入一条 pending 看看
  console.log('\n=== 测试插入一条假订单（紧接删除） ===')
  const testId = 'test_' + Date.now()
  const { error: insErr } = await admin.from('orders').insert({
    id: testId,
    user_id: null,
    email: 'test@test.com',
    tier: 'pro',
    type: 1,
    base_price: 6,
    real_price: 0.01,
    status: 'pending',
  })
  if (insErr) {
    console.log('插入测试失败:', insErr.message)
  } else {
    console.log('✓ 插入成功，立即清理...')
    await admin.from('orders').delete().eq('id', testId)
    console.log('✓ 清理完成')
  }
}

main().catch(console.error).finally(() => process.exit(0))
