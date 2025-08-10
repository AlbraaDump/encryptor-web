from flask import Flask, request, jsonify, render_template
from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.hazmat.primitives import serialization, hashes
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
import os

app = Flask(__name__)

# 🔐 توليد مفاتيح RSA (مرة واحدة فقط)
PRIVATE_KEY_FILE = 'private.pem'
PUBLIC_KEY_FILE = 'public.pem'

def generate_rsa_keys():
    if not os.path.exists(PRIVATE_KEY_FILE) or not os.path.exists(PUBLIC_KEY_FILE):
        private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        public_key = private_key.public_key()

        with open(PRIVATE_KEY_FILE, 'wb') as f:
            f.write(private_key.private_bytes(
                encoding=serialization.Encoding.PEM,
                format=serialization.PrivateFormat.TraditionalOpenSSL,
                encryption_algorithm=serialization.NoEncryption()
            ))

        with open(PUBLIC_KEY_FILE, 'wb') as f:
            f.write(public_key.public_bytes(
                encoding=serialization.Encoding.PEM,
                format=serialization.PublicFormat.SubjectPublicKeyInfo
            ))

def load_keys():
    with open(PRIVATE_KEY_FILE, 'rb') as f:
        private_key = serialization.load_pem_private_key(f.read(), password=None)
    with open(PUBLIC_KEY_FILE, 'rb') as f:
        public_key = serialization.load_pem_public_key(f.read())
    return private_key, public_key

generate_rsa_keys()
private_key, public_key = load_keys()

# 🔐 تشفير البيانات باستخدام AES
def aes_encrypt(data, key):
    iv = os.urandom(16)
    cipher = Cipher(algorithms.AES(key), modes.CBC(iv))
    encryptor = cipher.encryptor()

    pad_len = 16 - (len(data) % 16)
    padded_data = data + bytes([pad_len] * pad_len)

    encrypted = encryptor.update(padded_data) + encryptor.finalize()
    return iv + encrypted

# 🔓 فك التشفير باستخدام AES
def aes_decrypt(encrypted_data, key):
    iv = encrypted_data[:16]
    cipher = Cipher(algorithms.AES(key), modes.CBC(iv))
    decryptor = cipher.decryptor()
    padded = decryptor.update(encrypted_data[16:]) + decryptor.finalize()

    pad_len = padded[-1]
    return padded[:-pad_len]

# 🌐 الصفحة الرئيسية
@app.route('/')
def home():
    return render_template('index.html')

# 🔐 تشفير الرسالة
@app.route('/encrypt', methods=['POST'])
def encrypt():
    message = request.json['message'].encode()
    aes_key = os.urandom(32)  # AES-256

    encrypted_message = aes_encrypt(message, aes_key)
    encrypted_key = public_key.encrypt(
        aes_key,
        padding.OAEP(
            mgf=padding.MGF1(algorithm=hashes.SHA256()),
            algorithm=hashes.SHA256(),
            label=None
        )
    )

    return jsonify({
        'encrypted_message': encrypted_message.hex(),
        'encrypted_key': encrypted_key.hex()
    })

# 🔓 فك التشفير
@app.route('/decrypt', methods=['POST'])
def decrypt():
    encrypted_message = bytes.fromhex(request.json['encrypted_message'])
    encrypted_key = bytes.fromhex(request.json['encrypted_key'])

    aes_key = private_key.decrypt(
        encrypted_key,
        padding.OAEP(
            mgf=padding.MGF1(algorithm=hashes.SHA256()),
            algorithm=hashes.SHA256(),
            label=None
        )
    )

    decrypted_message = aes_decrypt(encrypted_message, aes_key)
    return jsonify({'result': decrypted_message.decode()})

if __name__ == '__main__':
    app.run(debug=True)