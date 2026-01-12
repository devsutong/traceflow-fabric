'use strict';

const FabricCAServices = require('fabric-ca-client');
const { Wallets } = require('fabric-network');
const path = require('path');
const fs = require('fs');

async function getWallet() {
    const walletPath = path.join(process.cwd(), '..', '..', '..', 'TraceFlow', 'fabric-network', 'wallet');
    return await Wallets.newFileSystemWallet(walletPath);
}

async function main() {
    try {
        // Load the connection profile
        const ccpPath = path.resolve(__dirname, 
            '..', '..', '..', 'fabric-dev', 'fabric-samples', 'test-network',
            'organizations', 'peerOrganizations', 'org1.example.com', 'connection-org1.json'
        );
        const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));

        // Get CA info
        const caInfo = ccp.certificateAuthorities['ca.org1.example.com'];
        
        // Load the CA TLS cert from file (more reliable than JSON sometimes)
        const caTLSCACertsPath = path.resolve(
            __dirname,
            '..', '..', '..', 'fabric-dev', 'fabric-samples', 'test-network',
            'organizations', 'fabric-ca', 'org1', 'tls-cert.pem'
        );
        const caTLSCACerts = fs.readFileSync(caTLSCACertsPath, 'utf8');

        // Create CA client
        const ca = new FabricCAServices(
            caInfo.url,
            { trustedRoots: caTLSCACerts, verify: false },
            caInfo.caName
        );

        // Create a wallet
        
        
        const wallet = await getWallet();

        // Check if admin already exists
        const identity = await wallet.get('admin');
        if (identity) {
            console.log('An identity for the admin user "admin" already exists in the wallet');
            return;
        }

        // Enroll admin with default credentials
        const enrollment = await ca.enroll({
            enrollmentID: 'admin',
            enrollmentSecret: 'adminpw'
        });

        // Build identity object
        const x509Identity = {
            credentials: {
                certificate: enrollment.certificate,
                privateKey: enrollment.key.toBytes(),
            },
            mspId: 'Org1MSP',
            type: 'X.509',
        };

        // Store in wallet
        await wallet.put('admin', x509Identity);
        console.log('✅ Successfully enrolled admin user "admin" and imported it into the wallet');

    } catch (error) {
        console.error(`Failed to enroll admin: ${error}`);
        process.exit(1);
    }
}

main();
