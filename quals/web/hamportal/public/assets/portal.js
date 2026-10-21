(() => {
    const page = document.body.dataset.page;
    if (page) {
        const active = document.querySelector(`[data-nav="${page}"]`);
        if (active) {
            active.classList.add('active');
            const tree = active.closest('.has-treeview');
            if (tree) {
                tree.classList.add('menu-open');
                const submenu = tree.querySelector('.nav-treeview');
                if (submenu) submenu.style.display = 'block';
            }
        }
    }

    const input = document.getElementById('dataSearchInput');
    const items = [...document.querySelectorAll('#sidebar > ul > li')];
    if (input) {
        input.addEventListener('input', () => {
            const query = input.value.trim().toLowerCase();
            items.forEach(item => {
                const matches = !query || item.textContent.toLowerCase().includes(query);
                item.style.display = matches ? '' : 'none';
                if (item.classList.contains('has-treeview')) {
                    const submenu = item.querySelector('.nav-treeview');
                    const hasActiveChild = Boolean(item.querySelector('.nav-link.active'));
                    if (query && matches) {
                        item.classList.add('menu-open');
                        if (submenu) submenu.style.display = 'block';
                    } else if (!query && !hasActiveChild) {
                        item.classList.remove('menu-open');
                        if (submenu) submenu.style.display = 'none';
                    }
                }
            });
        });
    }

    document.querySelectorAll('[data-print]').forEach(button => {
        button.addEventListener('click', () => window.print());
    });

    const markRead = document.getElementById('mark-all-read');
    if (markRead) {
        markRead.addEventListener('click', async () => {
            markRead.disabled = true;
            markRead.textContent = 'Memproses...';
            try {
                const response = await fetch('/api/notifications/read-all', { method: 'POST' });
                if (!response.ok) throw new Error('failed');
                document.querySelectorAll('[data-unread]').forEach(item => {
                    item.removeAttribute('data-unread');
                    item.classList.remove('portal-unread');
                });
                document.getElementById('notification-badge')?.remove();
                markRead.remove();
                const status = document.getElementById('notif-status');
                if (status) status.textContent = 'Semua notifikasi ditandai sudah dibaca.';
            } catch {
                markRead.disabled = false;
                markRead.textContent = 'Tandai semua dibaca';
                const status = document.getElementById('notif-status');
                if (status) status.textContent = 'Gagal memperbarui notifikasi. Coba lagi.';
            }
        });
    }

    const krsChecks = [...document.querySelectorAll('[data-krs-course]')];
    const krsTotal = document.getElementById('krs-total');
    if (krsChecks.length && krsTotal) {
        const updateTotal = () => {
            const total = krsChecks
                .filter(item => item.checked)
                .reduce((sum, item) => sum + Number(item.dataset.sks || 0), 0);
            krsTotal.textContent = `${total} SKS`;
        };
        krsChecks.forEach(item => item.addEventListener('change', updateTotal));
        updateTotal();
    }

    const faqSearch = document.getElementById('faq-search');
    if (faqSearch) {
        const faqItems = [...document.querySelectorAll('[data-faq-item]')];
        faqSearch.addEventListener('input', () => {
            const query = faqSearch.value.trim().toLowerCase();
            faqItems.forEach(item => {
                item.hidden = Boolean(query) && !item.textContent.toLowerCase().includes(query);
            });
        });
    }
})();
