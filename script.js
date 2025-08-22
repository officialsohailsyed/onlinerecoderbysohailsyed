class AIQRCodeGenerator {
    constructor() {
        this.currentQRData = null;
        this.suggestions = [];
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadSuggestions();
        this.setupAutoGenerate();
    }

    bindEvents() {
        // Generate button
        document.getElementById('generate-btn').addEventListener('click', () => {
            this.generateQRCode();
        });

        // Download button
        document.getElementById('download-btn').addEventListener('click', () => {
            this.downloadQRCode();
        });

        // Share button
        document.getElementById('share-btn').addEventListener('click', () => {
            this.shareQRCode();
        });

        // Copy button
        document.getElementById('copy-btn').addEventListener('click', () => {
            this.copyQRCode();
        });

        // Customization changes
        document.getElementById('qr-size').addEventListener('change', () => {
            if (this.currentQRData) this.generateQRCode();
        });

        document.getElementById('qr-color').addEventListener('change', () => {
            if (this.currentQRData) this.generateQRCode();
        });

        document.getElementById('qr-bg-color').addEventListener('change', () => {
            if (this.currentQRData) this.generateQRCode();
        });

        document.getElementById('qr-error-level').addEventListener('change', () => {
            if (this.currentQRData) this.generateQRCode();
        });

        // Enter key in input
        document.getElementById('qr-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.generateQRCode();
            }
        });
    }

    setupAutoGenerate() {
        let timeout;
        const input = document.getElementById('qr-input');
        
        input.addEventListener('input', () => {
            clearTimeout(timeout);
            timeout = setTimeout(() => {
                if (input.value.trim()) {
                    this.showSuggestions(input.value);
                } else {
                    this.hideSuggestions();
                }
            }, 500);
        });
    }

    async generateQRCode() {
        const input = document.getElementById('qr-input').value.trim();
        
        if (!input) {
            this.showToast('Please enter some text or URL', 'warning');
            return;
        }

        this.showLoading(true);
        
        try {
            const options = this.getCustomizationOptions();
            const qrDataURL = await QRCode.toDataURL(input, options);
            
            this.displayQRCode(qrDataURL);
            this.currentQRData = { input, qrDataURL, options };
            this.updateAnalytics(input);
            this.enableActions();
            
            this.showToast('QR Code generated successfully!', 'success');
        } catch (error) {
            console.error('Error generating QR code:', error);
            this.showToast('Error generating QR code', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    getCustomizationOptions() {
        const size = parseInt(document.getElementById('qr-size').value);
        const color = document.getElementById('qr-color').value;
        const backgroundColor = document.getElementById('qr-bg-color').value;
        const errorCorrectionLevel = document.getElementById('qr-error-level').value;

        return {
            width: size,
            height: size,
            color: {
                dark: color,
                light: backgroundColor
            },
            errorCorrectionLevel: errorCorrectionLevel,
            margin: 2
        };
    }

    displayQRCode(qrDataURL) {
        const container = document.getElementById('qr-container');
        container.innerHTML = `<img src="${qrDataURL}" alt="Generated QR Code">`;
    }

    updateAnalytics(input) {
        const type = this.detectType(input);
        const length = input.length;
        const complexity = this.calculateComplexity(input);
        const estimatedScans = this.estimateScans(input, complexity);

        document.getElementById('qr-type').textContent = type;
        document.getElementById('qr-length').textContent = length;
        document.getElementById('qr-complexity').textContent = complexity;
        document.getElementById('qr-scans').textContent = estimatedScans;
    }

    detectType(input) {
        if (input.startsWith('http://') || input.startsWith('https://')) {
            return 'URL';
        } else if (input.includes('@') && input.includes('.')) {
            return 'Email';
        } else if (input.match(/^\+?[\d\s\-\(\)]+$/)) {
            return 'Phone';
        } else if (input.match(/^[\w\.-]+@[\w\.-]+\.\w+$/)) {
            return 'Email';
        } else if (input.length > 50) {
            return 'Text';
        } else {
            return 'Short Text';
        }
    }

    calculateComplexity(input) {
        let score = 0;
        
        // Length factor
        score += Math.min(input.length / 10, 5);
        
        // Character variety
        const uniqueChars = new Set(input).size;
        score += Math.min(uniqueChars / 5, 3);
        
        // Special characters
        const specialChars = (input.match(/[^a-zA-Z0-9\s]/g) || []).length;
        score += Math.min(specialChars / 2, 2);
        
        // Numbers
        const numbers = (input.match(/\d/g) || []).length;
        score += Math.min(numbers / 3, 1);
        
        return Math.round(score);
    }

    estimateScans(input, complexity) {
        const type = this.detectType(input);
        let baseScans = 100;
        
        switch (type) {
            case 'URL':
                baseScans = 500;
                break;
            case 'Email':
                baseScans = 200;
                break;
            case 'Phone':
                baseScans = 150;
                break;
            default:
                baseScans = 100;
        }
        
        // Adjust based on complexity
        const complexityMultiplier = 1 + (complexity * 0.2);
        const estimated = Math.round(baseScans * complexityMultiplier);
        
        return estimated.toLocaleString();
    }

    enableActions() {
        document.getElementById('download-btn').disabled = false;
        document.getElementById('share-btn').disabled = false;
        document.getElementById('copy-btn').disabled = false;
    }

    async downloadQRCode() {
        if (!this.currentQRData) return;

        try {
            const link = document.createElement('a');
            link.download = `qr-code-${Date.now()}.png`;
            link.href = this.currentQRData.qrDataURL;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            this.showToast('QR Code downloaded successfully!', 'success');
        } catch (error) {
            this.showToast('Error downloading QR code', 'error');
        }
    }

    async shareQRCode() {
        if (!this.currentQRData) return;

        try {
            if (navigator.share) {
                await navigator.share({
                    title: 'QR Code',
                    text: this.currentQRData.input,
                    url: window.location.href
                });
            } else {
                // Fallback: copy to clipboard
                await navigator.clipboard.writeText(this.currentQRData.input);
                this.showToast('Content copied to clipboard!', 'success');
            }
        } catch (error) {
            this.showToast('Error sharing QR code', 'error');
        }
    }

    async copyQRCode() {
        if (!this.currentQRData) return;

        try {
            const response = await fetch(this.currentQRData.qrDataURL);
            const blob = await response.blob();
            await navigator.clipboard.write([
                new ClipboardItem({
                    'image/png': blob
                })
            ]);
            
            this.showToast('QR Code copied to clipboard!', 'success');
        } catch (error) {
            this.showToast('Error copying QR code', 'error');
        }
    }

    loadSuggestions() {
        this.suggestions = [
            'https://github.com',
            'https://linkedin.com',
            'https://twitter.com',
            'https://instagram.com',
            'https://youtube.com',
            'https://facebook.com',
            'https://whatsapp.com',
            'https://telegram.org',
            'https://discord.com',
            'https://slack.com',
            'https://notion.so',
            'https://figma.com',
            'https://spotify.com',
            'https://netflix.com',
            'https://amazon.com',
            'https://google.com',
            'https://stackoverflow.com',
            'https://medium.com',
            'https://dev.to',
            'https://producthunt.com'
        ];
    }

    showSuggestions(input) {
        const suggestionChips = document.getElementById('suggestion-chips');
        const aiSuggestions = document.getElementById('ai-suggestions');
        
        // Filter suggestions based on input
        const filtered = this.suggestions.filter(suggestion => 
            suggestion.toLowerCase().includes(input.toLowerCase()) ||
            this.isRelated(input, suggestion)
        ).slice(0, 5);

        if (filtered.length === 0) {
            this.hideSuggestions();
            return;
        }

        suggestionChips.innerHTML = '';
        
        filtered.forEach(suggestion => {
            const chip = document.createElement('button');
            chip.className = 'suggestion-chip';
            chip.textContent = suggestion;
            chip.addEventListener('click', () => {
                document.getElementById('qr-input').value = suggestion;
                this.generateQRCode();
            });
            suggestionChips.appendChild(chip);
        });

        aiSuggestions.style.display = 'block';
    }

    hideSuggestions() {
        document.getElementById('ai-suggestions').style.display = 'none';
    }

    isRelated(input, suggestion) {
        // Simple AI-like logic to determine if suggestions are related
        const inputWords = input.toLowerCase().split(/\s+/);
        const suggestionWords = suggestion.toLowerCase().split(/[\/\.]/);
        
        return inputWords.some(word => 
            suggestionWords.some(sWord => 
                sWord.includes(word) || word.includes(sWord)
            )
        );
    }

    showLoading(show) {
        const btn = document.getElementById('generate-btn');
        const originalText = btn.innerHTML;
        
        if (show) {
            btn.innerHTML = '<span class="loading"></span> Generating...';
            btn.disabled = true;
        } else {
            btn.innerHTML = originalText;
            btn.disabled = false;
        }
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = `toast ${type}`;
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new AIQRCodeGenerator();
});

// Add some additional AI-like features
class AIEnhancements {
    static analyzeInput(input) {
        const analysis = {
            sentiment: this.analyzeSentiment(input),
            category: this.categorizeInput(input),
            recommendations: this.getRecommendations(input)
        };
        return analysis;
    }

    static analyzeSentiment(input) {
        const positiveWords = ['good', 'great', 'awesome', 'amazing', 'love', 'like', 'happy', 'excellent'];
        const negativeWords = ['bad', 'terrible', 'hate', 'awful', 'dislike', 'sad', 'poor'];
        
        const words = input.toLowerCase().split(/\s+/);
        let score = 0;
        
        words.forEach(word => {
            if (positiveWords.includes(word)) score++;
            if (negativeWords.includes(word)) score--;
        });
        
        if (score > 0) return 'positive';
        if (score < 0) return 'negative';
        return 'neutral';
    }

    static categorizeInput(input) {
        if (input.includes('http')) return 'web';
        if (input.includes('@')) return 'communication';
        if (/\d{10,}/.test(input)) return 'contact';
        if (input.length > 100) return 'document';
        return 'general';
    }

    static getRecommendations(input) {
        const category = this.categorizeInput(input);
        const recommendations = [];
        
        switch (category) {
            case 'web':
                recommendations.push('Consider adding tracking parameters');
                recommendations.push('Use HTTPS for security');
                break;
            case 'communication':
                recommendations.push('Include subject line for emails');
                recommendations.push('Add contact name');
                break;
            case 'contact':
                recommendations.push('Include country code');
                recommendations.push('Add contact name');
                break;
            case 'document':
                recommendations.push('Consider using URL shortener');
                recommendations.push('Add description');
                break;
        }
        
        return recommendations;
    }
}