// Shared logic for all pages
(function(){
  // Storage keys
  const STORAGE = {
    EMPLOYEES: 'es_employees_v1',
    ENTRIES: 'es_entries_v1',
    ROOMS: 'es_rooms_v1'
  }

  // util: load/save
  function load(key){ try{ return JSON.parse(localStorage.getItem(key)||'[]') }catch(e){return[]} }
  function save(key, data){ localStorage.setItem(key, JSON.stringify(data)) }
  function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,7) }
  function formatDateTime(ts){ const d=new Date(ts); return d.toLocaleString('ar-EG') }

  // ------------------ Employees page ------------------
  if(document.getElementById('add-employee-form')){
    const form = document.getElementById('add-employee-form')
    const tableBody = document.querySelector('#employees-table tbody')

    function renderEmployees(){
      const emps = load(STORAGE.EMPLOYEES)
      const entries = load(STORAGE.ENTRIES)
      tableBody.innerHTML = ''
      emps.forEach(emp=>{
        // calculate remaining salary = salary - sum(discounts) + sum(bonuses)
        const empEntries = entries.filter(e=>e.employeeId===emp.id)
        let delta = 0
        empEntries.forEach(e=> delta += Number(e.amount))
        const remaining = (Number(emp.salary) - delta).toFixed(2)

        const tr = document.createElement('tr')
        tr.innerHTML = `
          <td>${emp.name}</td>
          <td>${emp.phone}</td>
          <td>${Number(emp.salary).toFixed(2)}</td>
          <td>${remaining}</td>
          <td><button class="btn" onclick="window.location='rewards.html#view-${emp.id}'">عرض</button></td>
          <td><button class="btn" style="background:#ef4444" onclick='(function(id){ if(confirm("حذف الموظف سيحذف سجلاته. متابعة؟")){ const emps=JSON.parse(localStorage.getItem("es_employees_v1")||"[]"); const filtered=emps.filter(x=>x.id!==id); localStorage.setItem("es_employees_v1", JSON.stringify(filtered)); // remove entries
            const allEntries=JSON.parse(localStorage.getItem("es_entries_v1")||"[]"); localStorage.setItem("es_entries_v1", JSON.stringify(allEntries.filter(x=>x.employeeId!==id)));
            location.reload(); } })('${emp.id}')">حذف</button></td>
        `
        tableBody.appendChild(tr)
      })
    }

    form.addEventListener('submit', e=>{
      e.preventDefault()
      const name = document.getElementById('emp-name').value.trim()
      const phone = document.getElementById('emp-phone').value.trim()
      const salary = document.getElementById('emp-salary').value
      if(!name||!phone||!salary) return alert('يرجى ملء كل الحقول')
      const emps = load(STORAGE.EMPLOYEES)
      emps.push({id:uid(), name, phone, salary})
      save(STORAGE.EMPLOYEES, emps)
      form.reset()
      renderEmployees()
    })

    renderEmployees()
  }

  // ------------------ Rewards/Entries page ------------------
  if(document.getElementById('entry-form')){
    const empSelect = document.getElementById('entry-employee')
    const entriesTable = document.querySelector('#entries-table tbody')

    function populateEmployees(){
      const emps = load(STORAGE.EMPLOYEES)
      empSelect.innerHTML = ''
      if(emps.length===0){ empSelect.innerHTML = '<option value="">لا يوجد موظفين</option>'; return }
      emps.forEach(e=>{
        const opt = document.createElement('option'); opt.value = e.id; opt.textContent = e.name + ' — ' + e.phone
        empSelect.appendChild(opt)
      })
    }

    function renderEntries(){
      const entries = load(STORAGE.ENTRIES)
      entriesTable.innerHTML = ''
      const emps = load(STORAGE.EMPLOYEES)
      entries.forEach(en=>{
        const emp = emps.find(x=>x.id===en.employeeId) || {name:'-'}
        const tr = document.createElement('tr')
        tr.innerHTML = `<td>${emp.name}</td><td>${Number(en.amount).toFixed(2)}</td><td>${en.amount>0? 'خصم':'مكافأة'}</td><td>${en.reason}</td><td>${formatDateTime(en.ts)}</td>`
        entriesTable.appendChild(tr)
      })
    }

    const form = document.getElementById('entry-form')
    form.addEventListener('submit', e=>{
      e.preventDefault()
      const employeeId = empSelect.value
      const amount = Number(document.getElementById('entry-amount').value)
      const reason = document.getElementById('entry-reason').value.trim()
      const wa = document.getElementById('entry-wa').checked
      if(!employeeId||!amount||!reason){ alert('يرجى ملء كل الحقول'); return }
      const entries = load(STORAGE.ENTRIES)
      const rec = {id: uid(), employeeId, amount, reason, ts: Date.now()}
      entries.unshift(rec)
      save(STORAGE.ENTRIES, entries)
      renderEntries()

      // ارسال واتساب — نفتح واجهة whatsapp مع رسالة مهيأة
      if(wa){
        const emps = load(STORAGE.EMPLOYEES)
        const emp = emps.find(x=>x.id===employeeId)
        if(emp && emp.phone){
          // ensure phone contains country code — if user entered local like 07... you may need to adjust
          let phone = emp.phone.replace(/[^0-9]/g,'')
          // If starts with 0 and length looks local (Iraq), replace 0 with 964
          if(/^0\d+/.test(phone)) phone = '964' + phone.replace(/^0+/,'')
          const type = amount>0? 'خصم' : 'مكافأة'
          const abs = Math.abs(Number(amount).toFixed(2))
          const date = new Date(rec.ts).toLocaleString('ar-EG')
          const text = `تم تطبيق ${type} بقيمة ${abs} دينار على حسابك.\nالسبب: ${reason}\nالتاريخ: ${date}`
          const url = 'https://wa.me/' + phone + '?text=' + encodeURIComponent(text)
          window.open(url, '_blank')
        }
      }

      form.reset()
      populateEmployees()
    })

    // anchor handling: open view for employee if link contains #view-<id>
    function handleAnchor(){
      if(location.hash.startsWith('#view-')){
        const id = location.hash.replace('#view-','')
        const emps = load(STORAGE.EMPLOYEES)
        const emp = emps.find(x=>x.id===id)
        if(emp){
          empSelect.value = id
        }
      }
    }

    populateEmployees()
    renderEntries()
    handleAnchor()
  }

  // ------------------ Rooms page ------------------
  if(document.getElementById('rooms-form')){
    const form = document.getElementById('rooms-form')
    const tableBody = document.querySelector('#rooms-table tbody')

    function renderRooms(){
      const rows = load(STORAGE.ROOMS).sort((a,b)=> new Date(b.date)-new Date(a.date))
      tableBody.innerHTML = ''
      rows.forEach(r=>{
        const tr = document.createElement('tr')
        const net = Number(r.total) - Number(r.fake)
        tr.innerHTML = `<td>${r.date}</td><td>${Number(r.total)}</td><td>${Number(r.fake)}</td><td>${net}</td><td>${r.fakeReason||''}</td>`
        tableBody.appendChild(tr)
      })
    }

    form.addEventListener('submit', e=>{
      e.preventDefault()
      const date = document.getElementById('room-date').value
      const total = Number(document.getElementById('room-total').value)
      const fake = Number(document.getElementById('room-fake').value)
      const fakeReason = document.getElementById('room-fake-reason').value.trim()
      if(!date) return alert('اختر تاريخاً')
      const rows = load(STORAGE.ROOMS)
      # if exists for same date, update
      const existing = rows.find(r=>r.date===date)
      if(existing){ existing.total = total; existing.fake = fake; existing.fakeReason = fakeReason; existing.ts = Date.now(); }
      else rows.push({id: uid(), date, total, fake, fakeReason, ts: Date.now()})
      save(STORAGE.ROOMS, rows)
      renderRooms()
      form.reset()
    })

    # set default date to today
    const today = new Date().toISOString().slice(0,10)
    document.getElementById('room-date').value = today
    renderRooms()
  }

})();