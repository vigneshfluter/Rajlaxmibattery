document.addEventListener('DOMContentLoaded', function() {
    generateTableRows();
    document.getElementById('billDate').valueAsDate = new Date();
    updateSidebarContent();
});

const STORAGE_KEY = 'rajlaxmi_invoices';

function getInvoiceList() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
}

function saveInvoiceList(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function generateTableRows() {
    const tbody = document.getElementById('itemsBody');
    let html = '';
    for(let i=1; i<=12; i++) {
        html += `
        <tr class="item-row">
            <td class="col-sr" style="text-align: center;">${i}</td>
            <td><input type="text" class="item-desc"></td>
            <td><input type="text" class="item-serial"></td>
            <td><input type="number" class="item-rate" oninput="calculateRow(${i})"></td>
            <td><input type="number" class="item-amount" readonly></td>
        </tr>`;
    }
    tbody.innerHTML = html;
}

function calculateRow(rowIndex) {
    const rows = document.querySelectorAll('#itemsBody tr');
    const row = rows[rowIndex-1]; 
    const rateInput = row.querySelector('.item-rate');
    const amountInput = row.querySelector('.item-amount');
    const rateVal = parseFloat(rateInput.value) || 0;
    amountInput.value = rateVal.toFixed(2);
    calculateGrandTotal();
}

function calculateGrandTotal() {
    let total = 0;
    document.querySelectorAll('.item-amount').forEach(input => {
        total += parseFloat(input.value) || 0;
    });
    document.getElementById('subTotal').value = total.toFixed(2);
}

function collectFormData() {
    const items = [];
    document.querySelectorAll('#itemsBody tr').forEach(row => {
        const desc = row.querySelector('.item-desc').value;
        const serial = row.querySelector('.item-serial').value;
        const rate = row.querySelector('.item-rate').value;
        const amount = row.querySelector('.item-amount').value;
        if(desc || serial || rate || amount) {
            items.push({ desc, serial, rate, amount });
        }
    });

    return {
        id: Date.now().toString(),
        date: document.getElementById('billDate').value,
        customerName: document.getElementById('custName').value,
        customerVillage: document.getElementById('custVillage').value,
        customerPhone: document.getElementById('custPhone').value,
        items: items,
        subTotal: document.getElementById('subTotal').value
    };
}

function saveData(isPrinting) {
    const data = collectFormData();
    if(!data.customerName) {
        showToast("Please enter customer name first.", false);
        return false;
    }
    const list = getInvoiceList();
    list.unshift(data);
    saveInvoiceList(list);
    updateSidebarContent();
    if(!isPrinting) showToast("Invoice Saved Successfully!", true);
    return true;
}

function saveAndPrint() {
    if(saveData(true)) {
        setTimeout(() => { window.print(); }, 200);
    }
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('active');
    updateSidebarContent();
}

function updateSidebarContent() {
    const container = document.getElementById('savedListContainer');
    const list = getInvoiceList();
    container.innerHTML = '';

    if(list.length === 0) {
        container.innerHTML = '<p style="color:#999; text-align:center;">No saved invoices.</p>';
        return;
    }

    list.forEach((invoice) => {
        const div = document.createElement('div');
        div.className = 'saved-list-item';
        const dateStr = new Date(invoice.date).toLocaleDateString();

        div.innerHTML = `
            <div class="saved-info">
                <div class="saved-date"><i class="far fa-calendar-alt"></i> ${dateStr}</div>
                <div class="saved-name">${invoice.customerName || 'Unknown Customer'}</div>
                <div style="font-size: 12px; color: #777;">Total: ${invoice.subTotal}</div>
            </div>
            <div class="sidebar-actions">
                <button class="sb-btn sb-btn-print" onclick="printSavedInvoice('${invoice.id}')"><i class="fas fa-print"></i> Print</button>
                <button class="sb-btn sb-btn-del" onclick="deleteInvoice('${invoice.id}')"><i class="fas fa-trash"></i> Delete</button>
            </div>
        `;
        container.appendChild(div);
    });
}

function loadInvoice(id) {
    document.getElementById('sidebar').classList.remove('active');

    const list = getInvoiceList();
    const data = list.find(item => item.id == id);
    
    if(data) {
        document.getElementById('billDate').value = data.date;
        document.getElementById('custName').value = data.customerName;
        document.getElementById('custVillage').value = data.customerVillage;
        document.getElementById('custPhone').value = data.customerPhone;

        document.querySelectorAll('#itemsBody input').forEach(i => i.value = '');

        const rows = document.querySelectorAll('#itemsBody tr');
        data.items.forEach((item, index) => {
            if(rows[index]) {
                rows[index].querySelector('.item-desc').value = item.desc;
                rows[index].querySelector('.item-serial').value = item.serial;
                rows[index].querySelector('.item-rate').value = item.rate;
                rows[index].querySelector('.item-amount').value = item.amount;
            }
        });
        
        calculateGrandTotal();
        showToast("Invoice Loaded", true);
    }
}

function printSavedInvoice(id) {
    loadInvoice(id);
    setTimeout(() => { window.print(); }, 300);
}

function deleteInvoice(id) {
    if(confirm("Are you sure you want to delete this bill?")) {
        let list = getInvoiceList();
        list = list.filter(item => item.id != id);
        saveInvoiceList(list);
        updateSidebarContent();
        showToast("Invoice Deleted", false);
    }
}

function showToast(message, isSuccess) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${isSuccess ? 'toast-success' : ''}`;
    toast.innerHTML = isSuccess ? `<i class="fas fa-check-circle"></i> ${message}` : message;
    container.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}