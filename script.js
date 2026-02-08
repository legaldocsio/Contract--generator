document.addEventListener('DOMContentLoaded', () => {

    /* --- APPLICATION STATE --- */
    const state = {
        email: localStorage.getItem('fcg_email'),
        isUnlocked: localStorage.getItem('fcg_unlocked') === 'true',
        logoData: null,
        signatureData: null,
        includeSignature: false, // New state for optional signature
        generatedText: ''
    };

    /* --- DOM ELEMENTS --- */
    const screens = {
        login: document.getElementById('screen-login'),
        paywall: document.getElementById('screen-paywall'),
        dashboard: document.getElementById('screen-dashboard')
    };

    const forms = {
        login: document.getElementById('login-form'),
        paywall: document.getElementById('paywall-form'),
        contract: document.getElementById('contract-form')
    };

    const inputs = {
        email: document.getElementById('login-email'),
        unlockCode: document.getElementById('unlock-code'),
        // Contract Inputs
        fName: document.getElementById('f-name'),
        fEmail: document.getElementById('f-email'),
        cName: document.getElementById('c-name'),
        cEmail: document.getElementById('c-email'),
        contractType: document.getElementById('contract-type'),
        country: document.getElementById('country'),
        startDate: document.getElementById('start-date'),
        endDate: document.getElementById('end-date'),
        projectDesc: document.getElementById('project-desc'),
        amount: document.getElementById('amount'),
        currency: document.getElementById('currency'),
        logoUpload: document.getElementById('logo-upload'),
        // Signature Toggle
        includeSignature: document.getElementById('include-signature')
    };

    const ui = {
        userStatus: document.getElementById('user-status-bar'),
        userEmailDisplay: document.getElementById('user-email-display'),
        paywallError: document.getElementById('paywall-error'),
        preview: document.getElementById('contract-preview'),
        logoPreviewContainer: document.getElementById('logo-preview-container'),
        logoPreviewImg: document.getElementById('logo-preview'),
        paymentSection: document.getElementById('payment-section'),
        // Signature
        signatureWrapper: document.getElementById('signature-wrapper'),
        canvas: document.getElementById('signature-pad')
    };

    const buttons = {
        logout: document.getElementById('logout-link'),
        generate: document.getElementById('btn-generate'),
        dlTxt: document.getElementById('btn-dl-txt'),
        dlPdf: document.getElementById('btn-dl-pdf'),
        removeLogo: document.getElementById('remove-logo'),
        clearSignature: document.getElementById('clear-signature')
    };

    /* --- INITIALIZATION --- */
    function init() {
        // Load saved form data if exists
        loadFormData();
        initSignaturePad();

        // Router Logic
        if (!state.email) {
            showScreen('login');
        } else if (!state.isUnlocked) {
            showScreen('paywall');
        } else {
            showDashboard();
        }
    }

    function showScreen(screenId) {
        Object.values(screens).forEach(s => s.classList.add('hidden'));
        screens[screenId].classList.remove('hidden');

        // UI Updates based on state
        if (state.email) {
            ui.userEmailDisplay.textContent = state.email;
            ui.userStatus.classList.remove('hidden');
        } else {
            ui.userStatus.classList.add('hidden');
        }
    }

    function showDashboard() {
        showScreen('dashboard');
    }

    /* --- SIGNATURE PAD LOGIC --- */
    let isDrawing = false;
    let lastX = 0;
    let lastY = 0;
    const ctx = ui.canvas.getContext('2d');

    function initSignaturePad() {
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        // Event listeners
        const start = (x, y) => { isDrawing = true;[lastX, lastY] = [x, y]; };
        const move = (x, y) => {
            if (!isDrawing) return;
            ctx.beginPath();
            ctx.moveTo(lastX, lastY);
            ctx.lineTo(x, y);
            ctx.stroke();
            [lastX, lastY] = [x, y];
        };
        const end = () => {
            if (isDrawing) {
                isDrawing = false;
                state.signatureData = ui.canvas.toDataURL();
            }
        };

        // Mouse
        ui.canvas.addEventListener('mousedown', e => start(e.offsetX, e.offsetY));
        ui.canvas.addEventListener('mousemove', e => move(e.offsetX, e.offsetY));
        ui.canvas.addEventListener('mouseup', end);
        ui.canvas.addEventListener('mouseout', end);

        // Touch
        ui.canvas.addEventListener('touchstart', e => {
            e.preventDefault();
            const rect = ui.canvas.getBoundingClientRect();
            const t = e.touches[0];
            start(t.clientX - rect.left, t.clientY - rect.top);
        }, { passive: false });
        ui.canvas.addEventListener('touchmove', e => {
            e.preventDefault();
            const rect = ui.canvas.getBoundingClientRect();
            const t = e.touches[0];
            move(t.clientX - rect.left, t.clientY - rect.top);
        }, { passive: false });
        ui.canvas.addEventListener('touchend', end);

        // Clear
        buttons.clearSignature.addEventListener('click', () => {
            ctx.clearRect(0, 0, ui.canvas.width, ui.canvas.height);
            state.signatureData = null;
        });

        // Toggle Visibility Logic
        inputs.includeSignature.addEventListener('change', (e) => {
            state.includeSignature = e.target.checked;
            if (state.includeSignature) {
                ui.signatureWrapper.classList.remove('hidden');
                // clear if just opened to ensure clean start
                // ctx.clearRect(0, 0, ui.canvas.width, ui.canvas.height);
            } else {
                ui.signatureWrapper.classList.add('hidden');
                state.signatureData = null; // Reset data if disabled
            }
        });
    }


    /* --- AUTH HANDLERS --- */
    forms.login.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = inputs.email.value.trim();
        if (email) {
            state.email = email;
            localStorage.setItem('fcg_email', email);
            init();
        }
    });

    forms.paywall.addEventListener('submit', (e) => {
        e.preventDefault();
        const code = inputs.unlockCode.value.trim();
        const VALID_CODE = 'UNLOCK-CG-2026';
        if (code === VALID_CODE) {
            state.isUnlocked = true;
            localStorage.setItem('fcg_unlocked', 'true');
            ui.paywallError.classList.add('hidden');
            inputs.unlockCode.value = '';
            init();
        } else {
            ui.paywallError.classList.remove('hidden');
            inputs.unlockCode.value = '';
        }
    });

    buttons.logout.addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.removeItem('fcg_email');
        localStorage.removeItem('fcg_unlocked');
        state.email = null;
        state.isUnlocked = false;
        location.reload();
    });

    /* --- FORM HANDLING --- */
    const formFields = document.querySelectorAll('.save-state');
    formFields.forEach(field => {
        field.addEventListener('input', () => {
            const formData = {};
            formFields.forEach(f => {
                if (f.id !== 'logo-upload') formData[f.id] = f.value;
            });
            localStorage.setItem('fcg_formData', JSON.stringify(formData));
        });
    });

    function loadFormData() {
        const saved = localStorage.getItem('fcg_formData');
        if (saved) {
            const data = JSON.parse(saved);
            Object.keys(data).forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = data[id];
            });
        }
    }

    inputs.contractType.addEventListener('change', (e) => {
        e.target.value === 'nda' ? ui.paymentSection.classList.add('hidden') : ui.paymentSection.classList.remove('hidden');
    });

    inputs.logoUpload.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            if (!['image/jpeg', 'image/png'].includes(file.type)) { alert('Invalid image'); return; }
            const reader = new FileReader();
            reader.onload = e => {
                state.logoData = e.target.result;
                ui.logoPreviewImg.src = state.logoData;
                ui.logoPreviewContainer.classList.remove('hidden');
            };
            reader.readAsDataURL(file);
        }
    });

    buttons.removeLogo.addEventListener('click', () => {
        state.logoData = null;
        inputs.logoUpload.value = '';
        ui.logoPreviewContainer.classList.add('hidden');
    });


    /* --- CONTRACT GENERATION --- */

    buttons.generate.addEventListener('click', generateContract);

    function generateContract() {
        const d = {
            fName: inputs.fName.value || '[Freelancer Name]',
            fEmail: inputs.fEmail.value || '[Freelancer Email]',
            cName: inputs.cName.value || '[Client Name]',
            cEmail: inputs.cEmail.value || '[Client Email]',
            type: inputs.contractType.value,
            country: inputs.country.value,
            start: inputs.startDate.value || '[Start Date]',
            end: inputs.endDate.value || '[End Date]',
            desc: inputs.projectDesc.value || '[Project Description]',
            amt: inputs.amount.value || '[0]',
            curr: inputs.currency.value,
            date: new Date().toLocaleDateString()
        };

        let content = `CONTRACT AGREEMENT\nDate: ${d.date}\n\n`;
        content += `BETWEEN:\n${d.fName} (${d.fEmail}) - hereinafter referred to as "Provider"\nAND\n${d.cName} (${d.cEmail}) - hereinafter referred to as "Client"\n\n`;

        if (d.type === 'freelance') {
            content += `1. SERVICES PROVIDED\nProvider agrees to provide the following services to Client:\n${d.desc}\n\n`;
            content += `2. TERM\nThis agreement is effective from ${d.start} until ${d.end}, unless terminated earlier.\n\n`;
            content += `3. COMPENSATION\nClient shall pay Provider the sum of ${d.curr} ${d.amt} for the services rendered.\n\n`;
            content += `4. INDEPENDENT CONTRACTOR\nProvider is an independent contractor and not an employee of the Client.\n\n`;
        } else {
            content += `1. CONFIDENTIAL INFORMATION\nParties wish to explore a business opportunity where Confidential Information may be exchanged.\n\n`;
            content += `2. OBLIGATIONS\nThe Receiving Party shall hold all Confidential Information in strict confidence and not disclose it to third parties.\n\n`;
            content += `3. TERM\nThis obligations of confidentiality shall survive for 2 years from the date hereof.\n\n`;
        }

        const nextClause = d.type === 'freelance' ? '5' : '4';
        let lawText = 'laws of International Trade and Commerce.';
        if (d.country === 'India') lawText = 'laws of the Republic of India. The courts in New Delhi shall have exclusive jurisdiction.';
        else if (d.country === 'USA') lawText = 'laws of the State of Delaware, United States of America.';
        else if (d.country === 'UK') lawText = 'laws of England and Wales.';
        else if (d.country === 'UAE') lawText = 'laws of the United Arab Emirates (Dubai Courts).';

        content += `${nextClause}. GOVERNING LAW & JURISDICTION\nThis Agreement shall be governed by the ${lawText}\n\n`;
        content += `${parseInt(nextClause) + 1}. TERMINATION\nEither party may terminate this agreement with written notice.\n\n`;

        content += `IN WITNESS WHEREOF, the parties have executed this Agreement.\n\n`;
        content += `_________________________\n${d.fName} (Provider)\n\n\n`;
        content += `_________________________\n${d.cName} (Client)\n`;

        state.generatedText = content;
        ui.preview.textContent = content;
        buttons.dlTxt.disabled = false;
        buttons.dlPdf.disabled = false;
    }

    /* --- DOWNLOAD HANDLERS --- */

    buttons.dlTxt.addEventListener('click', () => {
        if (!state.generatedText) return;
        const blob = new Blob([state.generatedText], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = generatedFilename('txt');
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });

    buttons.dlPdf.addEventListener('click', () => {
        if (!state.generatedText) return;
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 20;
        let cursorY = 20;

        // 1. Logo
        if (state.logoData) {
            const logoW = 40, logoH = 25;
            const x = (pageWidth - logoW) / 2;
            try {
                const fmt = state.logoData.startsWith('data:image/png') ? 'PNG' : 'JPEG';
                doc.addImage(state.logoData, fmt, x, cursorY, logoW, logoH);
                cursorY += logoH + 10;
            } catch (e) { console.error(e); }
        }

        // 2. Title
        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);
        doc.text("CONTRACT AGREEMENT", pageWidth / 2, cursorY, { align: "center" });
        cursorY += 15;

        // 3. Body
        doc.setFont("times", "normal");
        doc.setFontSize(11);
        const witnessIndex = state.generatedText.indexOf("IN WITNESS WHEREOF");
        const bodyText = witnessIndex > -1 ? state.generatedText.substring(0, witnessIndex) : state.generatedText;

        const lines = doc.splitTextToSize(bodyText.replace('CONTRACT AGREEMENT\n', ''), pageWidth - margin * 2);
        lines.forEach(line => {
            if (cursorY > pageHeight - 30) {
                doc.addPage();
                cursorY = 20;
            }
            doc.text(line, margin, cursorY);
            cursorY += 6;
        });

        // 4. Signatures
        if (cursorY > pageHeight - 60) { doc.addPage(); cursorY = 20; } else { cursorY += 10; }

        doc.text("IN WITNESS WHEREOF, the parties have executed this Agreement.", margin, cursorY);
        cursorY += 15;

        // Provider
        doc.text("_________________________", margin, cursorY);
        cursorY += 5;
        doc.text(`${inputs.fName.value || 'Provider'} (Provider)`, margin, cursorY);
        cursorY += 20;

        // Client
        // CHECK: Is digital signature active AND data exists?
        if (state.includeSignature && state.signatureData) {
            const sigW = 40, sigH = 15;
            doc.addImage(state.signatureData, 'PNG', margin, cursorY - 12, sigW, sigH);
            doc.text(`${inputs.cName.value || 'Client'} (Client)`, margin, cursorY + 5);
        } else {
            // Standard manual signing line
            doc.text("_________________________", margin, cursorY);
            doc.text(`${inputs.cName.value || 'Client'} (Client)`, margin, cursorY + 5);
        }

        doc.save(generatedFilename('pdf'));
    });

    function generatedFilename(ext) {
        const client = inputs.cName.value.replace(/[^a-zA-Z0-9]/g, '_') || 'Client';
        return `Contract_${client}.${ext}`;
    }

    init();
});
