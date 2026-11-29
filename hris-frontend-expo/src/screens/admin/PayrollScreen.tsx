import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert, Platform } from 'react-native';
import { Appbar, Button, DataTable, ActivityIndicator, Text, Portal, Modal, TextInput } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/axiosConfig';

const PayrollScreen = () => {
    const [loading, setLoading] = useState(false);
    const [payrollData, setPayrollData] = useState<any[]>([]);
    const [isFinal, setIsFinal] = useState(false);

    const [editModalVisible, setEditModalVisible] = useState(false);
    const [editItem, setEditItem] = useState<any>(null);
    const [editField, setEditField] = useState('');
    const [editValue, setEditValue] = useState('');

    const handleCalculate = async () => {
        setLoading(true);
        try {
            const response = await api.post('/payroll/calculate', {});
            if (response.data.success) {
                setPayrollData(response.data.data);
                setIsFinal(response.data.is_final);
            }
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'Gagal menghitung payroll.');
        } finally {
            setLoading(false);
        }
    };

    const handleReset = async () => {
        const execute = async () => {
            setLoading(true);
            try {
                await api.delete('/payroll/reset');
                Alert.alert('Sukses', 'Status Final Payroll bulan ini telah di-reset.');
                handleCalculate();
            } catch (error) {
                Alert.alert('Error', 'Gagal reset payroll.');
            } finally {
                setLoading(false);
            }
        };
        if (Platform.OS === 'web') { if (window.confirm('Yakin ingin reset status final payroll?')) execute(); }
        else { Alert.alert('Konfirmasi Reset', 'Yakin ingin reset status final payroll?', [{ text: 'Batal' }, { text: 'Ya, Reset', onPress: execute, style: 'destructive' }]); }
    };

    const handleSave = async () => {
        const execute = async () => {
            setLoading(true);
            try {
                await api.post('/payroll/save');
                Alert.alert('Sukses', 'Payroll berhasil disimpan dan difinalisasi.');
                handleCalculate();
            } catch (error) {
                Alert.alert('Error', 'Gagal menyimpan payroll.');
            } finally {
                setLoading(false);
            }
        };
        if (Platform.OS === 'web') { if (window.confirm('Finalisasi payroll bulan ini?')) execute(); }
        else { Alert.alert('Konfirmasi Finalisasi', 'Finalisasi payroll bulan ini?', [{ text: 'Batal' }, { text: 'Ya, Finalisasi', onPress: execute }]); }
    };

    const openEditModal = (item: any, field: string) => {
        setEditItem(item);
        setEditField(field);
        
        let initialVal = '0';
        if (field === 'pinjaman') initialVal = item.potongan.pinjaman?.toString();
        else if (field === 'lain') initialVal = item.potongan.lain?.toString();
        else if (field === 'thp') initialVal = item.gaji_bersih?.toString();
        else if (field === 'total_potongan') initialVal = item.total_pengurang?.toString();

        setEditValue(initialVal || '0');
        setEditModalVisible(true);
    };

    const handleSaveEdit = async () => {
        if (!editItem) return;
        try {
            await api.post('/payroll/update-deduction', {
                user_id: editItem.user_id,
                field: editField,
                value: parseFloat(editValue) || 0
            });
            setEditModalVisible(false);
            handleCalculate();
        } catch (error) {
            Alert.alert('Error', 'Gagal menyimpan perubahan.');
        }
    };

    useFocusEffect(
        React.useCallback(() => {
            handleCalculate();
        }, [])
    );
    
    const formatRupiah = (val: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(val || 0);

    return (
        <View style={styles.flex1}>
            <View style={styles.actionContainer}>
                <Button mode="contained" onPress={handleCalculate} disabled={loading || isFinal} icon="calculator">Hitung Ulang</Button>
                <Button mode="contained" onPress={handleSave} disabled={loading || isFinal} icon="content-save" buttonColor={isFinal ? 'green' : '#FF6B00'}>{isFinal ? 'Selesai (Final)' : 'Simpan & Final'}</Button>
                <Button mode="outlined" onPress={handleReset} disabled={loading} icon="delete-restore" textColor='red' style={{borderColor: 'red'}}>Reset Final</Button>
            </View>

            {loading ? (
                <ActivityIndicator animating={true} size="large" style={{ marginTop: 50 }} color="#FF6B00" />
            ) : (
                <View style={styles.tableContainer}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={true} contentContainerStyle={{flexGrow: 1, justifyContent: 'center'}}>
                        <DataTable style={styles.table}>
                            <DataTable.Header>
                                <DataTable.Title style={{width: 180}}>Nama Karyawan</DataTable.Title>
                                <DataTable.Title style={{width: 150}}>Bank & No Rek</DataTable.Title>
                                <DataTable.Title numeric style={{width: 150, justifyContent: 'center'}}>THP (Edit)</DataTable.Title>
                                <DataTable.Title numeric style={{width: 120, justifyContent: 'center'}}>BPJS Total</DataTable.Title>
                                <DataTable.Title numeric style={{width: 120, justifyContent: 'center'}}>PPh 21</DataTable.Title>
                                <DataTable.Title numeric style={{width: 120, justifyContent: 'center'}}>Pinjaman</DataTable.Title>
                                <DataTable.Title numeric style={{width: 120, justifyContent: 'center'}}>Lain-lain</DataTable.Title>
                                <DataTable.Title numeric style={{width: 150, justifyContent: 'center'}}>Total Pot. (Edit)</DataTable.Title>
                            </DataTable.Header>

                            {payrollData.map((item, index) => (
                                <DataTable.Row key={index}>
                                    <DataTable.Cell style={{width: 180}}>{item.nama}</DataTable.Cell>
                                    <DataTable.Cell style={{width: 150}}>{item.nama_bank || ''} {item.no_rekening}</DataTable.Cell>
                                    <DataTable.Cell numeric style={{width: 150, justifyContent: 'center'}}>
                                        <Button compact mode="text" textColor="black" labelStyle={{fontWeight: 'bold'}} onPress={() => openEditModal(item, 'thp')}>{formatRupiah(item.gaji_bersih)}</Button>
                                    </DataTable.Cell>
                                    <DataTable.Cell numeric style={{width: 120, justifyContent: 'center'}}>{formatRupiah((item.potongan.bpjs_tk || 0) + (item.potongan.bpjs_jp || 0) + (item.potongan.bpjs_kesehatan || 0))}</DataTable.Cell>
                                    <DataTable.Cell numeric style={{width: 120, justifyContent: 'center'}}>{formatRupiah(item.potongan.pph21)}</DataTable.Cell>
                                    <DataTable.Cell numeric style={{width: 120, justifyContent: 'center'}}>
                                        <Button compact onPress={() => openEditModal(item, 'pinjaman')}>{formatRupiah(item.potongan.pinjaman)}</Button>
                                    </DataTable.Cell>
                                    <DataTable.Cell numeric style={{width: 120, justifyContent: 'center'}}>
                                        <Button compact onPress={() => openEditModal(item, 'lain')}>{formatRupiah(item.potongan.lain)}</Button>
                                    </DataTable.Cell>
                                    <DataTable.Cell numeric style={{width: 150, justifyContent: 'center'}}>
                                        <Button compact mode="text" textColor="red" onPress={() => openEditModal(item, 'total_potongan')}>{formatRupiah(item.total_pengurang)}</Button>
                                    </DataTable.Cell>
                                </DataTable.Row>
                            ))}
                        </DataTable>
                    </ScrollView>
                </View>
            )}

            <Portal>
                <Modal visible={editModalVisible} onDismiss={() => setEditModalVisible(false)} contentContainerStyle={styles.modalStyle}>
                    <Text style={{fontSize: 18, fontWeight: 'bold', marginBottom: 15}}>Edit Manual: {editField.toUpperCase()}</Text>
                    <Text style={{color: 'gray', marginBottom: 10}}>Mengubah nilai ini akan mengabaikan perhitungan otomatis untuk kolom ini.</Text>
                    <TextInput label="Nilai Rupiah" value={editValue} onChangeText={setEditValue} keyboardType="numeric" mode="outlined" style={{marginBottom: 20}} />
                    <Button mode="contained" onPress={handleSaveEdit}>Simpan Perubahan</Button>
                </Modal>
            </Portal>
        </View>
    );
};

const styles = StyleSheet.create({
    flex1: { flex: 1, backgroundColor: '#F5F5F5' },
    actionContainer: { flexDirection: 'row', padding: 15, gap: 10, justifyContent: 'center', flexWrap: 'wrap', backgroundColor: '#fff', elevation: 2 },
    tableContainer: { flex: 1, margin: 10, backgroundColor: '#fff', borderRadius: 8, elevation: 2, overflow: 'hidden' },
    table: { minWidth: 1100 },
    modalStyle: { backgroundColor: 'white', padding: 25, margin: 20, borderRadius: 12, maxWidth: 400, alignSelf: 'center', width: '100%' }
});

export default PayrollScreen;