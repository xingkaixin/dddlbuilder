import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { FieldRow } from '@ddlbuilder/shared-types';
import { render } from '@/__tests__/utils/test-utils';
import { MobileFieldList } from '@/components/App/table/MobileFieldList';
import {
  useFieldRowMutations,
  type EditableFieldUpdateArgs,
} from '@/components/App/table/useFieldRowMutations';

const createRow = (overrides: Partial<FieldRow> & { id: string }): FieldRow => ({
  fieldName: '',
  fieldType: '',
  fieldComment: '',
  nullable: true,
  defaultKind: 'none',
  defaultValue: '',
  onUpdate: 'none',
  ...overrides,
});

function MobileFieldListHarness({
  initialRows,
  onFieldUpdateSpy,
}: {
  initialRows: FieldRow[];
  onFieldUpdateSpy?: (...args: EditableFieldUpdateArgs) => void;
}) {
  const [rows, setRows] = useState<FieldRow[]>(initialRows);
  const { updateCellValue } = useFieldRowMutations({ setRows });

  return (
    <MobileFieldList
      rows={rows}
      setRows={setRows}
      rowWarnings={rows.map(() => [])}
      dbType="mysql"
      onSelectFieldId={() => {}}
      onUpdateField={(...args) => {
        onFieldUpdateSpy?.(...args);
        updateCellValue(...args);
      }}
      onUpdateEnumValues={(rowIndex, fieldType, enumMeta) => {
        setRows((prev) =>
          prev.map((row, idx) => (idx === rowIndex ? { ...row, fieldType, enumMeta } : row)),
        );
      }}
      onAddSingleRow={() => {
        const nextRow = createRow({ id: `row-added-${rows.length + 1}` });
        setRows((prev) => [...prev, nextRow]);

        return { rowIndex: rows.length, rowId: nextRow.id };
      }}
      onRemoveRow={(rowIndex) => {
        setRows((prev) => prev.filter((_, idx) => idx !== rowIndex));
      }}
      onDragResult={() => {}}
    />
  );
}

describe('MobileFieldList', () => {
  it('清空字段名并重新输入新名称时仅在提交时更新一次，避免中途置空导致索引/外键引用被清理', async () => {
    const updateSpy = vi.fn<(...args: EditableFieldUpdateArgs) => void>();
    render(
      <MobileFieldListHarness
        initialRows={[
          createRow({
            id: 'f1',
            fieldName: 'id',
            fieldType: 'BIGINT',
            fieldComment: '主键',
            nullable: false,
          }),
        ]}
        onFieldUpdateSpy={updateSpy}
      />,
    );

    const list = screen.getByTestId('mobile-field-list');
    expect(list.querySelectorAll('input, textarea, select')).toHaveLength(0);

    await userEvent.click(screen.getByTestId('mobile-field-row-0'));
    await screen.findByTestId('mobile-field-editor-sheet');

    const nameInput = screen.getByLabelText('字段名');
    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, 'user_id');

    // 输入过程中不应把空字符串写回 store
    expect(updateSpy).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: '完成' }));

    await waitFor(() => {
      expect(screen.queryByTestId('mobile-field-editor-sheet')).not.toBeInTheDocument();
    });
    expect(updateSpy).toHaveBeenCalledTimes(1);
    expect(updateSpy).toHaveBeenCalledWith(0, 'fieldName', 'user_id');
    expect(screen.getByTestId('mobile-field-row-0')).toHaveTextContent('user_id');
  });

  it('在类型草稿输入中按 Escape 仅取消草稿而不提交也不关闭抽屉，再次按 Escape 才关闭', async () => {
    const updateSpy = vi.fn<(...args: EditableFieldUpdateArgs) => void>();
    render(
      <MobileFieldListHarness
        initialRows={[
          createRow({
            id: 'f1',
            fieldName: 'email',
            fieldType: 'VARCHAR(100)',
            fieldComment: '邮箱',
          }),
        ]}
        onFieldUpdateSpy={updateSpy}
      />,
    );

    await userEvent.click(screen.getByTestId('mobile-field-row-0'));
    await screen.findByTestId('mobile-field-editor-sheet');

    const typeInput = screen.getByLabelText('字段类型');
    await userEvent.clear(typeInput);
    await userEvent.type(typeInput, 'VARCHAR(16)');
    await userEvent.keyboard('{Escape}');

    expect(screen.getByTestId('mobile-field-editor-sheet')).toBeVisible();
    expect(screen.getByLabelText('字段类型')).toHaveValue('VARCHAR(100)');
    expect(updateSpy).not.toHaveBeenCalled();

    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByTestId('mobile-field-editor-sheet')).not.toBeInTheDocument();
    });
    expect(updateSpy).not.toHaveBeenCalled();
  });

  it('抽屉内支持快捷类型、开关、上一/下一字段切换，以及空行直接删/非空行二次确认', async () => {
    render(
      <MobileFieldListHarness
        initialRows={[
          createRow({
            id: 'f1',
            fieldName: 'id',
            fieldType: 'INT',
            fieldComment: '主键',
            nullable: false,
          }),
          createRow({
            id: 'f2',
            fieldName: 'status',
            fieldType: 'TINYINT(1)',
            fieldComment: '状态',
            nullable: false,
          }),
        ]}
      />,
    );

    await userEvent.click(screen.getByTestId('mobile-field-row-0'));
    await screen.findByTestId('mobile-field-editor-sheet');

    await userEvent.click(screen.getByRole('button', { name: 'BIGINT' }));
    expect(screen.getByLabelText('字段类型')).toHaveValue('BIGINT');

    const nullableSwitch = screen.getByRole('switch', { name: '是否为空' });
    await userEvent.click(nullableSwitch);
    expect(nullableSwitch).toHaveAttribute('aria-checked', 'true');

    await userEvent.click(screen.getByRole('button', { name: '下一个字段' }));
    expect(screen.getByLabelText('字段名')).toHaveValue('status');
    await userEvent.click(screen.getByRole('button', { name: '完成' }));

    await waitFor(() => {
      expect(screen.queryByTestId('mobile-field-editor-sheet')).not.toBeInTheDocument();
    });

    // 新增空字段后直接删除无需二次确认
    await userEvent.click(screen.getByTestId('mobile-add-field-button'));
    await screen.findByTestId('mobile-field-editor-sheet');
    await userEvent.click(screen.getByRole('button', { name: '删除此字段' }));
    await waitFor(() => {
      expect(screen.queryByTestId('mobile-field-editor-sheet')).not.toBeInTheDocument();
    });
    expect(screen.queryByTestId('mobile-field-row-2')).not.toBeInTheDocument();

    // 非空字段删除需二次确认
    await userEvent.click(screen.getByTestId('mobile-field-row-1'));
    await screen.findByTestId('mobile-field-editor-sheet');
    fireEvent.click(screen.getByRole('button', { name: '删除此字段' }));

    expect(await screen.findByText('删除字段行')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: '确定删除' }));
    await waitFor(() => {
      expect(screen.queryByTestId('mobile-field-row-1')).not.toBeInTheDocument();
    });
  });

  it('输入类型草稿后直接点快捷类型仅提交选中预设；IME 组字期间 Enter/Escape 不打断输入', async () => {
    const updateSpy = vi.fn<(...args: EditableFieldUpdateArgs) => void>();
    render(
      <MobileFieldListHarness
        initialRows={[
          createRow({
            id: 'f1',
            fieldName: 'bio',
            fieldType: 'VARCHAR(255)',
            fieldComment: '简介',
          }),
        ]}
        onFieldUpdateSpy={updateSpy}
      />,
    );

    await userEvent.click(screen.getByTestId('mobile-field-row-0'));
    await screen.findByTestId('mobile-field-editor-sheet');

    const typeInput = screen.getByLabelText('字段类型');
    await userEvent.clear(typeInput);
    await userEvent.type(typeInput, 'VARCHAR(16)');

    // 模拟输入法组字期间按下 Enter 与 Escape（含 Safari keyCode=229 场景），不应提交或取消草稿
    fireEvent.keyDown(typeInput, { key: 'Enter', isComposing: true });
    fireEvent.keyDown(typeInput, { key: 'Enter', isComposing: false, keyCode: 229 });
    fireEvent.keyDown(typeInput, { key: 'Escape', isComposing: true });
    expect(typeInput).toHaveValue('VARCHAR(16)');
    expect(updateSpy).not.toHaveBeenCalled();

    // 从快捷类型按钮开始滑动触发 pointercancel 后，后续失焦仍应正常提交草稿
    const textPresetButton = screen.getByRole('button', { name: 'TEXT' });
    fireEvent.pointerDown(textPresetButton);
    fireEvent.pointerCancel(textPresetButton);
    fireEvent.blur(typeInput);
    expect(updateSpy).toHaveBeenCalledTimes(1);
    expect(updateSpy).toHaveBeenCalledWith(0, 'fieldType', 'VARCHAR(16)');

    // 再次输入草稿后直接点击快捷类型按钮 TEXT，应丢弃草稿并仅提交 TEXT
    updateSpy.mockClear();
    await userEvent.clear(typeInput);
    await userEvent.type(typeInput, 'VARCHAR(8)');
    await userEvent.click(textPresetButton);
    expect(updateSpy).toHaveBeenCalledTimes(1);
    expect(updateSpy).toHaveBeenCalledWith(0, 'fieldType', 'TEXT');
    expect(screen.getByLabelText('字段类型')).toHaveValue('TEXT');
  });
});
