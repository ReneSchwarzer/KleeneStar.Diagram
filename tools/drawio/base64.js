/**
 * The object Base64 draw.io falls back to where a browser lacks btoa and atob. draw.io's own comes
 * from a page without a stated license, so this one is written for KleeneStar on top of the browser.
 */
window.Base64 = {
    /**
     * Encodes a text.
     * @param {string} input - The text, or a string of bytes.
     * @param {boolean} [binary] - Whether the input is a string of bytes already.
     * @returns {string} The encoded text.
     */
    encode(input, binary) {
        return window.btoa(binary ? input : unescape(encodeURIComponent(input)));
    },

    /**
     * Decodes a text.
     * @param {string} input - The encoded text.
     * @param {boolean} [binary] - Whether the bytes are returned as they are.
     * @returns {string} The text, or a string of bytes.
     */
    decode(input, binary) {
        const bytes = window.atob(String(input).replace(/[^A-Za-z0-9+/=]/g, ""));

        return binary ? bytes : new TextDecoder("utf-8").decode(Uint8Array.from(bytes, (character) => character.charCodeAt(0)));
    }
};
