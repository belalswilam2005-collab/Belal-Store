// استبدل السطرين 2 و 3 في ملف main.js بهذا الكود:
const botToken = "8537174965:AAGnPLFamBn16COyvv1Rt4q5zvBqsqpnyLc"; 
const chatId = "1205394848";

// قاعدة بيانات المنتجات (الافتراضية)
let customProducts = JSON.parse(localStorage.getItem('belalStoreProducts')) || [
    { 
        id: 1, name: "Black Urban Hoodie", price: 1200, category: "MEN", 
        img: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600", 
        colors: ["أسود", "رمادي"], sizes: ["M", "L", "XL"] 
    },
    { 
        id: 2, name: "Desert Cargo Pants", price: 1550, category: "MEN", 
        img: "https://images.unsplash.com/photo-1617114919297-3c8ddb01f599?w=600", 
        colors: ["بيج", "زيتي"], sizes: ["32", "34", "36"] 
    }
];

let cart = JSON.parse(localStorage.getItem('belalCart')) || [];
let activeCat = 'MEN';

function enterStore(cat) {
    activeCat = cat;
    document.getElementById('welcome-page').classList.add('hidden');
    document.getElementById('main-header').classList.remove('hidden');
    document.getElementById('category-title').innerText = `COLLECTION | ${cat}`;
    showSection('shop-section');
}

function showSection(id) {
    document.querySelectorAll('.content-section').forEach(s => s.classList.add('hidden'));
    document.getElementById(id).classList.remove('hidden');
    if(id === 'shop-section') renderProducts();
    if(id === 'checkout-section') renderCart();
    if(id === 'admin-section') renderAdminProducts();
    window.scrollTo(0,0);
}

// حماية صفحة الأدمن
function checkAdminAccess() {
    const user = prompt("Admin ID:");
    const pass = prompt("Password:");
    if(user === "admin" && pass === "123") { // يمكنك تغيير كلمة السر هنا
        showSection('admin-section');
    } else { alert("بيانات الدخول خاطئة!"); }
}

function renderProducts() {
    const display = document.getElementById('products-display');
    display.innerHTML = '';
    const filtered = customProducts.filter(p => p.category === activeCat);
    filtered.forEach(p => {
        let colors = p.colors.map(c => `<option value="${c}">${c.trim()}</option>`).join('');
        let sizes = p.sizes.map(s => `<option value="${s}">${s.trim()}</option>`).join('');
        display.innerHTML += `
            <div class="product-card">
                <img src="${p.img}">
                <div class="product-meta">
                    <h3>${p.name}</h3>
                    <strong class="price">${p.price} EGP</strong>
                    <div class="selectors">
                        <select id="color-${p.id}">${colors}</select>
                        <select id="size-${p.id}">${sizes}</select>
                    </div>
                </div>
                <button class="add-btn" onclick="addToBag(${p.id})">ADD TO BAG</button>
            </div>`;
    });
}

function addToBag(id) {
    const p = customProducts.find(item => item.id === id);
    const color = document.getElementById(`color-${id}`).value;
    const size = document.getElementById(`size-${id}`).value;
    cart.push({ ...p, selectedColor: color, selectedSize: size });
    localStorage.setItem('belalCart', JSON.stringify(cart));
    updateUI();
    alert("تمت الإضافة للسلة");
}

function updateUI() {
    document.getElementById('cart-count').innerText = cart.length;
}

function renderCart() {
    const list = document.getElementById('cart-summary-list');
    const totalEl = document.getElementById('final-total');
    let total = 0;
    list.innerHTML = '';
    cart.forEach((item, idx) => {
        total += item.price;
        list.innerHTML += `<div class="cart-item">
            <img src="${item.img}" style="width:50px; height:50px; object-fit:cover;">
            <div>
                <h4>${item.name}</h4>
                <p>${item.selectedColor} | ${item.selectedSize}</p>
                <strong>${item.price} EGP</strong>
                <button onclick="remove(${idx})" style="color:red; border:none; background:none; cursor:pointer;">حذف</button>
            </div>
        </div>`;
    });
    totalEl.innerText = `${total} EGP`;
}

function remove(idx) {
    cart.splice(idx, 1);
    localStorage.setItem('belalCart', JSON.stringify(cart));
    renderCart(); updateUI();
}

// الوظيفة الأساسية: إرسال الطلب للتليجرام
async function processOrder(e) {
    e.preventDefault();
    if(cart.length === 0) return alert("السلة فارغة!");

    const submitBtn = document.getElementById('submit-btn');
    submitBtn.innerText = "جاري إرسال الطلب...";
    submitBtn.disabled = true;

    const name = document.getElementById('cust-name').value;
    const phone = document.getElementById('cust-phone').value;
    const address = document.getElementById('cust-address').value;
    const total = document.getElementById('final-total').innerText;

    // تجهيز الرسالة للبوت
    let itemsText = cart.map(i => `- ${i.name} (${i.selectedColor} / ${i.selectedSize})`).join('\n');
    let telegramMessage = `📦 طلب جديد!\n\n👤 العميل: ${name}\n📞 الهاتف: ${phone}\n📍 العنوان: ${address}\n\n🛒 المشتريات:\n${itemsText}\n\n💰 الإجمالي: ${total}`;

    try {
        const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: chatId, text: telegramMessage })
        });

        if(response.ok) {
            // عرض الرسيد للعميل
            document.getElementById('receipt-content').innerHTML = `
                <p><strong>الاسم:</strong> ${name}</p>
                <p><strong>الإجمالي المدفوع:</strong> ${total}</p>
                <hr>
                <p>تم إرسال تفاصيل الطلب بنجاح. سيتم التواصل معك قريباً.</p>
            `;
            showSection('receipt-section');
            cart = [];
            localStorage.setItem('belalCart', JSON.stringify(cart));
            updateUI();
        } else {
            throw new Error();
        }
    } catch (error) {
        alert("فشل إرسال الطلب للتليجرام. تأكد من أنك قمت بعمل Start للبوت.");
        submitBtn.innerText = "تأكيد وطلب المنتج";
        submitBtn.disabled = false;
    }
}

// لوحة الأدمن (إضافة وحذف منتجات)
function renderAdminProducts() {
    const list = document.getElementById('admin-product-list');
    list.innerHTML = '';
    customProducts.forEach(p => {
        list.innerHTML += `<div style="display:flex; justify-content:space-between; background:#fff; padding:10px; margin-bottom:5px;">
            <span>${p.name} - ${p.price} EGP</span>
            <button onclick="deleteProduct(${p.id})" style="color:red; cursor:pointer;">حذف</button>
        </div>`;
    });
}

function deleteProduct(id) {
    customProducts = customProducts.filter(p => p.id !== id);
    localStorage.setItem('belalStoreProducts', JSON.stringify(customProducts));
    renderAdminProducts();
}

function addNewProduct(e) {
    e.preventDefault();
    const newP = {
        id: Date.now(),
        name: document.getElementById('p-name').value,
        price: parseInt(document.getElementById('p-price').value),
        category: document.getElementById('p-cat').value,
        img: document.getElementById('p-img').value,
        colors: document.getElementById('p-colors').value.split(','),
        sizes: document.getElementById('p-sizes').value.split(',')
    };
    customProducts.push(newP);
    localStorage.setItem('belalStoreProducts', JSON.stringify(customProducts));
    alert("تمت الإضافة!");
    document.getElementById('adminForm').reset();
    renderAdminProducts();
}

window.onload = updateUI;