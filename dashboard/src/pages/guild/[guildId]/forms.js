import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { FileText, Plus, Trash2, Edit2, Eye, Check, GripVertical } from 'lucide-react';
import { DashboardLayout } from '../../../components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardDescription } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { Input, Textarea } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { Badge } from '../../../components/ui/Badge';
import { useToast } from '../../../components/ui/Toast';
import api from '../../../lib/api';

export default function FormBuilderPage() {
  const router = useRouter();
  const { guildId } = router.query;
  const { success, error } = useToast();

  const [loading, setLoading] = useState(true);
  const [options, setOptions] = useState([]);
  const [selectedOptionId, setSelectedOptionId] = useState('');
  const [questions, setQuestions] = useState([]);

  // Question Modal
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState({
    id: 'q1',
    label: 'What is the issue you are experiencing?',
    placeholder: 'Describe your issue in detail...',
    style: 'PARAGRAPH',
    required: true,
    minLength: 10,
    maxLength: 1000,
  });

  const fetchOptions = async () => {
    if (!guildId) return;
    try {
      const res = await api.get(`/panels/guild/${guildId}`);
      const opts = res.data.allOptions || [];
      setOptions(opts);
      if (opts.length > 0) {
        setSelectedOptionId(opts[0].optionId);
        setQuestions(opts[0].formQuestions || []);
      }
    } catch (err) {
      console.error('Failed to load options:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOptions();
  }, [guildId]);

  const handleSelectOption = (optId) => {
    setSelectedOptionId(optId);
    const opt = options.find((o) => o.optionId === optId);
    setQuestions(opt?.formQuestions || []);
  };

  const handleSaveQuestions = async () => {
    const opt = options.find((o) => o.optionId === selectedOptionId);
    if (!opt) return;

    try {
      await api.post(`/panels/guild/${guildId}/${opt.panelId}/options`, {
        ...opt,
        formQuestions: questions,
      });
      success('Form questions saved successfully!');
      fetchOptions();
    } catch (err) {
      error('Failed to save questions');
    }
  };

  const handleAddQuestion = () => {
    const qWithId = {
      ...editingQuestion,
      id: editingQuestion.id || ('q_' + Date.now().toString().slice(-6))
    };
    setQuestions([...questions, qWithId]);
    setQuestionModalOpen(false);
    success('Question added to form!');
  };

  const handleDeleteQuestion = (idx) => {
    setQuestions(questions.filter((_, i) => i !== idx));
  };

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">Form Builder</h1>
          <p className="text-xs text-text-secondary mt-1">
            Build custom modal forms that prompt users for required information upon ticket creation.
          </p>
        </div>

        <Button size="sm" onClick={handleSaveQuestions}>
          Save Form
        </Button>
      </div>

      {/* Target Option Selector */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-text-secondary">Attach Form To Department:</span>
            <div className="w-64">
              <Select
                value={selectedOptionId}
                onChange={(e) => handleSelectOption(e.target.value)}
                options={options.map((o) => ({
                  label: `${o.emoji || '🎫'} ${o.label} (${o.optionId})`,
                  value: o.optionId,
                }))}
              />
            </div>
          </div>

          <Button
            size="sm"
            variant="secondary"
            icon={Plus}
            onClick={() => {
              setEditingQuestion({
                id: `q_${Date.now().toString().slice(-4)}`,
                label: 'Please describe the steps to reproduce:',
                placeholder: '1. Click on...\n2. Then...',
                style: 'PARAGRAPH',
                required: true,
                minLength: 5,
                maxLength: 1000,
              });
              setQuestionModalOpen(true);
            }}
          >
            Add Question
          </Button>
        </div>
      </Card>

      {/* Questions Editor & Live Discord Modal Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Questions List (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Form Fields & Prompts</CardTitle>
              <CardDescription>Drag or configure questions asked in the Discord popup modal.</CardDescription>
            </CardHeader>

            <div className="space-y-3">
              {questions.length > 0 ? (
                questions.map((q, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-4 rounded-xl bg-surface-secondary border border-border"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-lg bg-surface flex items-center justify-center font-bold text-xs text-text-muted">
                        {idx + 1}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-text-primary">{q.label}</span>
                          {q.required && <Badge variant="urgent" size="sm">Required</Badge>}
                        </div>
                        <span className="text-[11px] text-text-muted mt-0.5 block">
                          Format: {q.style === 'SHORT' ? 'Short Single Line' : 'Multi-line Paragraph'}
                        </span>
                      </div>
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Trash2}
                      className="hover:text-danger"
                      onClick={() => handleDeleteQuestion(idx)}
                    />
                  </div>
                ))
              ) : (
                <div className="text-center py-10 text-xs text-text-muted">
                  No questions configured. Tickets for this category will be created directly without asking modal questions.
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Right: Discord Modal Preview (5 Cols) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-primary" />
              Discord Modal Form Preview
            </span>
          </div>

          <div className="bg-[#313338] rounded-2xl p-6 border border-[#232428] shadow-2xl space-y-4">
            <div className="border-b border-[#3F4147] pb-3 flex items-center justify-between">
              <h3 className="font-bold text-white text-sm">Ticket Information Form</h3>
              <span className="text-xs text-[#949BA4]">✕</span>
            </div>

            <div className="space-y-4">
              {questions.map((q, idx) => (
                <div key={idx} className="space-y-1.5">
                  <label className="text-[11px] font-bold text-[#DBDEE1] uppercase tracking-wider block">
                    {q.label} {q.required && <span className="text-red-400">*</span>}
                  </label>
                  {q.style === 'SHORT' ? (
                    <div className="bg-[#1E1F22] border border-[#2B2D31] rounded-lg p-2.5 text-xs text-[#949BA4]">
                      {q.placeholder || 'Type answer here...'}
                    </div>
                  ) : (
                    <div className="bg-[#1E1F22] border border-[#2B2D31] rounded-lg p-2.5 text-xs text-[#949BA4] h-20">
                      {q.placeholder || 'Detailed explanation...'}
                    </div>
                  )}
                </div>
              ))}

              <div className="pt-2 flex justify-end gap-2">
                <button type="button" className="px-4 py-2 rounded text-xs font-semibold bg-[#5865F2] text-white hover:bg-[#4752C4]">
                  Submit
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Question Modal */}
      <Modal
        isOpen={questionModalOpen}
        onClose={() => setQuestionModalOpen(false)}
        title="Add Form Question"
        description="Configure a question field for the Discord modal popup."
      >
        <div className="space-y-4 text-xs">
          <Input
            label="Question Label / Title"
            value={editingQuestion.label}
            onChange={(e) => setEditingQuestion({ ...editingQuestion, label: e.target.value })}
            placeholder="e.g. In-game Username / Transaction ID"
          />

          <Input
            label="Placeholder Text"
            value={editingQuestion.placeholder}
            onChange={(e) => setEditingQuestion({ ...editingQuestion, placeholder: e.target.value })}
            placeholder="e.g. Enter your identifier here..."
          />

          <Select
            label="Input Style"
            value={editingQuestion.style}
            onChange={(e) => setEditingQuestion({ ...editingQuestion, style: e.target.value })}
            options={[
              { label: 'Paragraph (Multi-line text box)', value: 'PARAGRAPH' },
              { label: 'Short (Single-line input)', value: 'SHORT' },
            ]}
          />

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="req-checkbox"
              checked={editingQuestion.required}
              onChange={(e) => setEditingQuestion({ ...editingQuestion, required: e.target.checked })}
              className="rounded bg-surface border-border text-primary focus:ring-primary w-4 h-4"
            />
            <label htmlFor="req-checkbox" className="text-xs font-medium text-text-primary cursor-pointer">
              Mark this field as mandatory / required
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button variant="secondary" onClick={() => setQuestionModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleAddQuestion}>
              Add to Form
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
