class AIQRGenerator {
    constructor() {
        this.init();
        this.currentQRCode = null;
        this.currentCanvas = null;
    }

    init() {
        this.bindEvents();
        this.updateColorValues();
    }

    bindEvents() {
        // Main generation button
        document.getElementById('generate-btn').addEventListener('click', () => {
            this.generateQRCode();
        });

        // Color input changes
        document.getElementById('fg-color').addEventListener('input', (e) => {
            this.updateColorValue('fg-color', e.target.value);
        });

        document.getElementById('bg-color').addEventListener('input', (e) => {
            this.updateColorValue('bg-color', e.target.value);
        });

        // Download buttons
        document.getElementById('download-png').addEventListener('click', () => {
            this.downloadQR('png');
        });

        document.getElementById('download-svg').addEventListener('click', () => {
            this.downloadQR('svg');
        });

        document.getElementById('download-pdf').addEventListener('click', () => {
            this.downloadQR('pdf');
        });

        // Real-time generation on input change
        document.getElementById('qr-input').addEventListener('input', () => {
            this.debounceGenerate();
        });

        // Auto-generate on option changes
        ['style-theme', 'qr-size', 'error-correction', 'fg-color', 'bg-color', 'ai-styling', 'ai-pattern'].forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.addEventListener('change', () => {
                    if (document.getElementById('qr-input').value.trim()) {
                        this.generateQRCode();
                    }
                });
            }
        });
    }

    debounceGenerate() {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
            const input = document.getElementById('qr-input').value.trim();
            if (input) {
                this.generateQRCode();
            }
        }, 500);
    }

    updateColorValue(inputId, value) {
        const wrapper = document.getElementById(inputId).parentElement;
        const valueSpan = wrapper.querySelector('.color-value');
        valueSpan.textContent = value;
    }

    updateColorValues() {
        this.updateColorValue('fg-color', '#000000');
        this.updateColorValue('bg-color', '#ffffff');
    }

    async generateQRCode() {
        const input = document.getElementById('qr-input').value.trim();
        
        if (!input) {
            this.showError('Please enter some text or URL to generate QR code');
            return;
        }

        const generateBtn = document.getElementById('generate-btn');
        const qrContainer = document.getElementById('qr-container');
        
        // Show loading state
        generateBtn.classList.add('btn-loading');
        generateBtn.disabled = true;
        qrContainer.innerHTML = '<div class="placeholder loading"><i class="fas fa-spinner fa-spin"></i><p>Generating QR Code...</p></div>';

        try {
            // Get options
            const options = this.getQROptions();
            
            // Generate QR code
            const canvas = await this.createQRCode(input, options);
            
            // Apply AI enhancements if enabled
            if (document.getElementById('ai-styling').checked || document.getElementById('ai-pattern').checked) {
                await this.applyAIEnhancements(canvas, options);
            }

            // Display the QR code
            this.displayQRCode(canvas);
            
            // Show download options
            document.getElementById('download-section').style.display = 'block';
            
            this.showSuccess('QR Code generated successfully!');

        } catch (error) {
            console.error('Error generating QR code:', error);
            this.showError('Failed to generate QR code. Please try again.');
        } finally {
            // Remove loading state
            generateBtn.classList.remove('btn-loading');
            generateBtn.disabled = false;
        }
    }

    getQROptions() {
        return {
            text: document.getElementById('qr-input').value.trim(),
            size: parseInt(document.getElementById('qr-size').value),
            errorCorrectionLevel: document.getElementById('error-correction').value,
            foregroundColor: document.getElementById('fg-color').value,
            backgroundColor: document.getElementById('bg-color').value,
            theme: document.getElementById('style-theme').value,
            aiStyling: document.getElementById('ai-styling').checked,
            aiPattern: document.getElementById('ai-pattern').checked
        };
    }

    async createQRCode(text, options) {
        return new Promise((resolve, reject) => {
            const canvas = document.createElement('canvas');
            
            QRCode.toCanvas(canvas, text, {
                width: options.size,
                margin: 2,
                color: {
                    dark: options.foregroundColor,
                    light: options.backgroundColor
                },
                errorCorrectionLevel: options.errorCorrectionLevel
            }, (error) => {
                if (error) {
                    reject(error);
                } else {
                    this.currentCanvas = canvas;
                    resolve(canvas);
                }
            });
        });
    }

    async applyAIEnhancements(canvas, options) {
        const ctx = canvas.getContext('2d');
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        
        // Apply theme-based enhancements
        switch (options.theme) {
            case 'artistic':
                this.applyArtisticFilter(ctx, canvas);
                break;
            case 'gradient':
                this.applyGradientEffect(ctx, canvas, options);
                break;
            case 'neon':
                this.applyNeonEffect(ctx, canvas, options);
                break;
            case 'modern':
                this.applyModernEffect(ctx, canvas);
                break;
        }

        // Apply AI pattern generation if enabled
        if (options.aiPattern) {
            this.generateAIPattern(ctx, canvas, options);
        }

        // Apply smart styling if enabled
        if (options.aiStyling) {
            this.applySmartStyling(ctx, canvas, options);
        }
    }

    applyArtisticFilter(ctx, canvas) {
        // Add subtle artistic effects
        const gradient = ctx.createRadialGradient(
            canvas.width / 2, canvas.height / 2, 0,
            canvas.width / 2, canvas.height / 2, canvas.width / 2
        );
        gradient.addColorStop(0, 'rgba(139, 92, 246, 0.1)');
        gradient.addColorStop(1, 'rgba(99, 102, 241, 0.05)');
        
        ctx.globalCompositeOperation = 'overlay';
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = 'source-over';
    }

    applyGradientEffect(ctx, canvas, options) {
        // Create gradient overlay
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        gradient.addColorStop(0, this.hexToRgba(options.foregroundColor, 0.9));
        gradient.addColorStop(0.5, this.hexToRgba('#8b5cf6', 0.8));
        gradient.addColorStop(1, this.hexToRgba(options.foregroundColor, 0.9));
        
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = 'source-over';
    }

    applyNeonEffect(ctx, canvas, options) {
        // Add glow effect
        ctx.shadowColor = '#06b6d4';
        ctx.shadowBlur = 10;
        ctx.globalCompositeOperation = 'screen';
        
        // Redraw with glow
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        ctx.putImageData(imageData, 0, 0);
        
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.globalCompositeOperation = 'source-over';
    }

    applyModernEffect(ctx, canvas) {
        // Add subtle modern styling with rounded corners effect
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        
        // Apply slight blur and contrast enhancement
        for (let i = 0; i < data.length; i += 4) {
            if (data[i] < 128) { // Dark pixels
                data[i] = Math.max(0, data[i] - 10);     // R
                data[i + 1] = Math.max(0, data[i + 1] - 10); // G
                data[i + 2] = Math.max(0, data[i + 2] - 10); // B
            }
        }
        
        ctx.putImageData(imageData, 0, 0);
    }

    generateAIPattern(ctx, canvas, options) {
        // Generate AI-inspired patterns in the quiet zones
        const size = canvas.width;
        const patternSize = Math.floor(size * 0.05);
        
        // Create subtle pattern in corners
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = this.hexToRgba(options.foregroundColor, 0.1);
        
        // Top-left corner pattern
        this.drawPattern(ctx, 0, 0, patternSize, 'circle');
        // Top-right corner pattern
        this.drawPattern(ctx, size - patternSize, 0, patternSize, 'diamond');
        // Bottom-left corner pattern
        this.drawPattern(ctx, 0, size - patternSize, patternSize, 'triangle');
        // Bottom-right corner pattern
        this.drawPattern(ctx, size - patternSize, size - patternSize, patternSize, 'star');
        
        ctx.globalCompositeOperation = 'source-over';
    }

    drawPattern(ctx, x, y, size, type) {
        ctx.save();
        ctx.translate(x + size/2, y + size/2);
        
        switch (type) {
            case 'circle':
                ctx.beginPath();
                ctx.arc(0, 0, size/3, 0, Math.PI * 2);
                ctx.fill();
                break;
            case 'diamond':
                ctx.beginPath();
                ctx.moveTo(0, -size/3);
                ctx.lineTo(size/3, 0);
                ctx.lineTo(0, size/3);
                ctx.lineTo(-size/3, 0);
                ctx.closePath();
                ctx.fill();
                break;
            case 'triangle':
                ctx.beginPath();
                ctx.moveTo(0, -size/3);
                ctx.lineTo(size/3, size/3);
                ctx.lineTo(-size/3, size/3);
                ctx.closePath();
                ctx.fill();
                break;
            case 'star':
                this.drawStar(ctx, 0, 0, 5, size/3, size/6);
                ctx.fill();
                break;
        }
        
        ctx.restore();
    }

    drawStar(ctx, cx, cy, spikes, outerRadius, innerRadius) {
        let rot = Math.PI / 2 * 3;
        let x = cx;
        let y = cy;
        const step = Math.PI / spikes;

        ctx.beginPath();
        ctx.moveTo(cx, cy - outerRadius);

        for (let i = 0; i < spikes; i++) {
            x = cx + Math.cos(rot) * outerRadius;
            y = cy + Math.sin(rot) * outerRadius;
            ctx.lineTo(x, y);
            rot += step;

            x = cx + Math.cos(rot) * innerRadius;
            y = cy + Math.sin(rot) * innerRadius;
            ctx.lineTo(x, y);
            rot += step;
        }

        ctx.lineTo(cx, cy - outerRadius);
        ctx.closePath();
    }

    applySmartStyling(ctx, canvas, options) {
        // AI-powered smart styling based on content type
        const text = options.text.toLowerCase();
        
        if (this.isURL(text)) {
            this.applyWebStyling(ctx, canvas);
        } else if (this.isEmail(text)) {
            this.applyEmailStyling(ctx, canvas);
        } else if (this.isPhone(text)) {
            this.applyPhoneStyling(ctx, canvas);
        } else {
            this.applyTextStyling(ctx, canvas);
        }
    }

    isURL(text) {
        try {
            new URL(text);
            return true;
        } catch {
            return text.includes('http') || text.includes('www.');
        }
    }

    isEmail(text) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
    }

    isPhone(text) {
        return /^[\+]?[1-9][\d]{0,15}$/.test(text.replace(/[\s\-\(\)]/g, ''));
    }

    applyWebStyling(ctx, canvas) {
        // Add web-themed styling
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
        gradient.addColorStop(0, 'rgba(6, 182, 212, 0.1)');
        gradient.addColorStop(1, 'rgba(99, 102, 241, 0.1)');
        
        ctx.globalCompositeOperation = 'overlay';
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = 'source-over';
    }

    applyEmailStyling(ctx, canvas) {
        // Add email-themed styling
        ctx.globalCompositeOperation = 'overlay';
        ctx.fillStyle = 'rgba(16, 185, 129, 0.1)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = 'source-over';
    }

    applyPhoneStyling(ctx, canvas) {
        // Add phone-themed styling
        ctx.globalCompositeOperation = 'overlay';
        ctx.fillStyle = 'rgba(245, 158, 11, 0.1)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = 'source-over';
    }

    applyTextStyling(ctx, canvas) {
        // Add general text styling
        ctx.globalCompositeOperation = 'overlay';
        ctx.fillStyle = 'rgba(139, 92, 246, 0.08)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = 'source-over';
    }

    displayQRCode(canvas) {
        const qrContainer = document.getElementById('qr-container');
        const theme = document.getElementById('style-theme').value;
        
        // Clear container
        qrContainer.innerHTML = '';
        
        // Add theme class
        canvas.className = `qr-code qr-${theme}`;
        
        // Add to container
        qrContainer.appendChild(canvas);
        qrContainer.classList.add('has-qr');
        
        // Store reference
        this.currentQRCode = canvas;
    }

    async downloadQR(format) {
        if (!this.currentQRCode) {
            this.showError('No QR code to download');
            return;
        }

        const options = this.getQROptions();
        const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
        const filename = `qr-code-${timestamp}`;

        try {
            switch (format) {
                case 'png':
                    this.downloadAsPNG(filename);
                    break;
                case 'svg':
                    await this.downloadAsSVG(filename, options);
                    break;
                case 'pdf':
                    this.downloadAsPDF(filename);
                    break;
            }
            
            this.showSuccess(`QR code downloaded as ${format.toUpperCase()}`);
        } catch (error) {
            console.error('Download error:', error);
            this.showError(`Failed to download as ${format.toUpperCase()}`);
        }
    }

    downloadAsPNG(filename) {
        const link = document.createElement('a');
        link.download = `${filename}.png`;
        link.href = this.currentQRCode.toDataURL('image/png');
        link.click();
    }

    async downloadAsSVG(filename, options) {
        // Generate SVG version
        const svgString = await this.generateSVGQRCode(options);
        const blob = new Blob([svgString], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.download = `${filename}.svg`;
        link.href = url;
        link.click();
        
        URL.revokeObjectURL(url);
    }

    downloadAsPDF(filename) {
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF();
        
        const imgData = this.currentQRCode.toDataURL('image/png');
        const imgWidth = 100;
        const imgHeight = 100;
        const x = (pdf.internal.pageSize.getWidth() - imgWidth) / 2;
        const y = (pdf.internal.pageSize.getHeight() - imgHeight) / 2;
        
        pdf.addImage(imgData, 'PNG', x, y, imgWidth, imgHeight);
        pdf.save(`${filename}.pdf`);
    }

    async generateSVGQRCode(options) {
        return new Promise((resolve, reject) => {
            QRCode.toString(options.text, {
                type: 'svg',
                width: options.size,
                margin: 2,
                color: {
                    dark: options.foregroundColor,
                    light: options.backgroundColor
                },
                errorCorrectionLevel: options.errorCorrectionLevel
            }, (error, svgString) => {
                if (error) {
                    reject(error);
                } else {
                    resolve(svgString);
                }
            });
        });
    }

    hexToRgba(hex, alpha = 1) {
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    showSuccess(message) {
        this.showMessage(message, 'success');
    }

    showError(message) {
        this.showMessage(message, 'error');
    }

    showMessage(message, type) {
        // Remove existing messages
        const existingMessages = document.querySelectorAll('.success-message, .error-message');
        existingMessages.forEach(msg => msg.remove());

        // Create new message
        const messageDiv = document.createElement('div');
        messageDiv.className = `${type}-message`;
        messageDiv.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-triangle'}"></i>
            ${message}
        `;

        // Insert after generate button
        const generateBtn = document.getElementById('generate-btn');
        generateBtn.parentNode.insertBefore(messageDiv, generateBtn.nextSibling);

        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (messageDiv.parentNode) {
                messageDiv.remove();
            }
        }, 5000);
    }

    // AI-powered suggestions based on input content
    suggestOptimalSettings(text) {
        const suggestions = {
            theme: 'classic',
            errorCorrection: 'M',
            colors: {
                foreground: '#000000',
                background: '#ffffff'
            }
        };

        if (this.isURL(text)) {
            suggestions.theme = 'modern';
            suggestions.errorCorrection = 'H';
            suggestions.colors.foreground = '#6366f1';
        } else if (this.isEmail(text)) {
            suggestions.theme = 'minimal';
            suggestions.colors.foreground = '#10b981';
        } else if (this.isPhone(text)) {
            suggestions.theme = 'artistic';
            suggestions.colors.foreground = '#f59e0b';
        }

        return suggestions;
    }

    applyAISuggestions() {
        const text = document.getElementById('qr-input').value.trim();
        if (!text) return;

        const suggestions = this.suggestOptimalSettings(text);
        
        // Apply suggestions with smooth transitions
        document.getElementById('style-theme').value = suggestions.theme;
        document.getElementById('error-correction').value = suggestions.errorCorrection;
        document.getElementById('fg-color').value = suggestions.colors.foreground;
        document.getElementById('bg-color').value = suggestions.colors.background;
        
        this.updateColorValues();
        
        // Show suggestion notification
        this.showSuccess('AI suggestions applied! Generating optimized QR code...');
        
        // Generate with new settings
        setTimeout(() => this.generateQRCode(), 500);
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const generator = new AIQRGenerator();
    
    // Add AI suggestion button
    const aiSuggestBtn = document.createElement('button');
    aiSuggestBtn.innerHTML = '<i class="fas fa-lightbulb"></i> AI Suggestions';
    aiSuggestBtn.className = 'generate-btn';
    aiSuggestBtn.style.background = 'linear-gradient(135deg, #10b981, #06b6d4)';
    aiSuggestBtn.style.marginTop = '0.5rem';
    
    aiSuggestBtn.addEventListener('click', () => {
        generator.applyAISuggestions();
    });
    
    // Insert AI suggestion button
    const generateBtn = document.getElementById('generate-btn');
    generateBtn.parentNode.insertBefore(aiSuggestBtn, generateBtn.nextSibling);

    // Demo functionality - generate sample QR code
    setTimeout(() => {
        document.getElementById('qr-input').value = 'https://github.com/yourusername/ai-qr-generator';
        generator.generateQRCode();
    }, 1000);
});

// Add some utility functions for enhanced AI features
class AIPatternGenerator {
    static generateRandomPattern(size) {
        const patterns = ['dots', 'lines', 'waves', 'geometric'];
        const pattern = patterns[Math.floor(Math.random() * patterns.length)];
        return this[pattern](size);
    }

    static dots(size) {
        // Generate dot pattern
        return `<pattern id="dots" patternUnits="userSpaceOnUse" width="${size/20}" height="${size/20}">
                    <circle cx="${size/40}" cy="${size/40}" r="${size/80}" fill="rgba(99,102,241,0.1)"/>
                </pattern>`;
    }

    static lines(size) {
        // Generate line pattern
        return `<pattern id="lines" patternUnits="userSpaceOnUse" width="${size/10}" height="${size/10}">
                    <path d="M0,0 L${size/10},${size/10}" stroke="rgba(139,92,246,0.1)" stroke-width="1"/>
                </pattern>`;
    }

    static waves(size) {
        // Generate wave pattern
        return `<pattern id="waves" patternUnits="userSpaceOnUse" width="${size/8}" height="${size/16}">
                    <path d="M0,${size/32} Q${size/16},0 ${size/8},${size/32}" stroke="rgba(6,182,212,0.1)" stroke-width="1" fill="none"/>
                </pattern>`;
    }

    static geometric(size) {
        // Generate geometric pattern
        return `<pattern id="geometric" patternUnits="userSpaceOnUse" width="${size/15}" height="${size/15}">
                    <rect width="${size/30}" height="${size/30}" fill="rgba(245,158,11,0.1)"/>
                </pattern>`;
    }
}